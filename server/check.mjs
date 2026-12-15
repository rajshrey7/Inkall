import { budget } from './budget.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gateway } from './index.mjs';
const token = 'a'.repeat(32);
const quote = 'Protein is 12.3 g';
const card = { front: 'How much protein?', back: '12.3 g', quote };
function setup(t, output, meter) {
  const calls = [];
  const server = gateway(
    token,
    'fake',
    async (url, options) => {
      assert.equal(
        url,
        'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent',
      );
      assert.equal(options.headers['x-goog-api-key'], 'fake');
      calls.push(JSON.parse(options.body));
      return Response.json({
        candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(output) }] } }],
      });
    },
    meter,
  ).listen(0, '127.0.0.1');
  t.after(() => server.close());
  return {
    calls,
    post: async (path, value, auth = token) => {
      if (!server.listening) await new Promise((resolve) => server.once('listening', resolve));
      return fetch('http://127.0.0.1:' + server.address().port + '/' + path, {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + auth, 'Content-Type': 'application/json' },
        body: JSON.stringify({ value }),
      });
    },
  };
}
test('unauthorized and malformed requests do not reach provider', async (t) => {
  const { post, calls } = setup(t, {});
  assert.equal((await post('study', quote, 'bad')).status, 401);
  assert.equal((await post('read', 'https://example.org')).status, 400);
  assert.equal((await post('study', '[?]')).status, 400);
  assert.equal((await post('study', 'x'.repeat(16001))).status, 400);
  assert.equal(calls.length, 0);
});
test('page preserves uncertainty and line breaks', async (t) => {
  const { post, calls } = setup(t, { lines: ['First', '[?] g'] });
  assert.deepEqual(await (await post('read', '/9j/AAAA')).json(), { text: 'First\n[?] g' });
  assert.equal(calls[0].generationConfig.responseMimeType, 'application/json');
  assert.equal(calls[0].contents[0].parts[0].inlineData.mimeType, 'image/jpeg');
});
test('reject fabricated excerpts, numeric suffixes and false question quantities', async (t) => {
  const { post } = setup(t, {
    highlights: [quote, 'extra'],
    cards: [
      { ...card, back: '2.3 g' },
      { ...card, back: '123 g' },
      { ...card, front: 'Why 12.3 kg?' },
      card,
      card,
    ],
  });
  assert.deepEqual(await (await post('study', quote)).json(), { highlights: [quote], cards: [card] });
});
test('bad results fail closed and calls are capped', async (t) => {
  const { post, calls } = setup(t, {}, budget({ limit: 30, rpm: 30 }));
  for (let i = 0; i < 30; i++) assert.equal((await post('study', quote)).status, 502);
  assert.equal((await post('study', quote)).status, 429);
  assert.equal(calls.length, 30);
});
test('startup identifies configuration errors without revealing values', () => {
  for (const [code, key, message] of [
    [undefined, 'fake', 'Missing INKALL_TOKEN'],
    [token, ' ', 'Missing GEMINI_API_KEY'],
    [token, token, 'INKALL_TOKEN must differ'],
    ['INKALL_TOKEN=' + token, 'fake', 'Invalid INKALL_TOKEN'],
    [token, 'GEMINI_API_KEY=fake', 'Invalid GEMINI_API_KEY'],
  ]) {
    assert.throws(
      () => gateway(code, key),
      (e) => e.message.startsWith(message) && !e.message.includes(token) && !e.message.includes('fake'),
    );
  }
  assert.doesNotThrow(() => gateway(' ' + token + '\n', ' fake '));
});
test('quiz binds choices to valid indexes, rejects repeats and filters unsupported quantities', async (t) => {
  const good = { index: 0, wrong: ['A', 'B', 'C'], explanation: 'Wrong 99 kg' };
  const { post } = setup(t, {
    items: [
      { ...good, index: 1 },
      { ...good, wrong: ['a', 'A', 'B'] },
      { ...good, wrong: ['12.3 g', 'B', 'C'] },
      good,
      good,
    ],
  });
  const res = await post('quiz', [card]);
  assert.deepEqual(await res.json(), { items: [{ ...good, explanation: card.front + ' ' + card.back }] });
  assert.equal((await post('quiz', Array(11).fill(card))).status, 400);
});
test('study respects request size and excluded questions', async (t) => {
  const { generate } = await import('./provider.mjs');
  const send = async () =>
    Response.json({
      candidates: [
        {
          finishReason: 'STOP',
          content: {
            parts: [
              {
                text: JSON.stringify({
                  cards: [card, { ...card, front: 'Alternative?' }, { ...card, front: 'Third?' }],
                  highlights: [],
                }),
              },
            ],
          },
        },
      ],
    });
  const result = await generate('study', quote, 'fake', send, { limit: 1, exclude: [card.front] });
  assert.deepEqual(
    result.cards.map((c) => c.front),
    ['Alternative?'],
  );
});
test('450 daily, 12 rolling starts per minute, then Pacific midnight recovery', async () => {
  let time = Date.parse('2026-07-01T12:00Z');
  const m = budget({
    now: () => time,
    sleep: async (ms) => {
      time += ms;
    },
  });
  for (let i = 0; i < 450; i++) await m.run('read', i, async () => i);
  assert.ok(time >= Date.parse('2026-07-01T12:37Z'));
  await assert.rejects(
    m.run('read', 451, async () => 0),
    { status: 429 },
  );
  time = Date.parse('2026-07-02T06:59Z');
  assert.equal(m.usage().remaining, 0);
  time += 60000;
  assert.equal(m.usage().remaining, 450);
});
test('identical work coalesces, expires and counts only provider starts', async () => {
  let time = 0;
  const m = budget({ now: () => time });
  const run = () => m.run('quiz', 'same', async () => 1);
  await Promise.all([run(), run()]);
  await run();
  assert.equal(m.usage().used, 1);
  time += 600001;
  await run();
  assert.equal(m.usage().used, 2);
});
test('restart restores counters without saving content', async () => {
  const fs = await import('node:fs');
  const dir = fs.mkdtempSync('/tmp/quota-'),
    path = dir + '/usage';
  try {
    await budget({ path }).run('read', 'private', async () => 1);
    assert.equal(budget({ path }).usage().used, 1);
    assert.ok(!fs.readFileSync(path, 'utf8').includes('private'));
  } finally {
    fs.rmSync(dir, { recursive: true });
  }
});
