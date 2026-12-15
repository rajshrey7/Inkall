/* global expect, test,jest,beforeEach */
jest.mock('../src/features/cloud/service', () => ({ request: jest.fn() }));
const { request } = require('../src/features/cloud/service');
const { study, quiz, sections } = require('../src/features/cloud/jobs');
const { pages } = require('../src/features/capture/pages');
const job = { token: 'fake', signal: new AbortController().signal, status: () => {} };
const ok = (value) => ({ ok: true, value });
beforeEach(() => request.mockReset());
test('sections respect input budget and preserve a long unbroken document', () => {
  const text = 'a'.repeat(120000);
  const parts = sections(text, 100);
  expect(parts.join('')).toBe(text);
  expect(parts.every((p) => p.length <= 16000)).toBe(true);
  expect(sections('One. Two. Three.', 25)).toEqual(['One. Two. Three.']);
});
test.each([10, 25, 50, 100])('fills %i cards across constrained calls without duplicates', async (target) => {
  const cards = Array.from({ length: 100 }, (_, i) => ({
    front: 'Question ' + i + '?',
    back: 'v' + i,
    quote: 'fact v' + i,
  }));
  request.mockImplementation(async (kind, value, token, signal, { limit, exclude }) => {
    expect(limit).toBeLessThanOrEqual(20);
    return ok({ cards: cards.slice(exclude.length, exclude.length + limit), highlights: [] });
  });
  const res = await study(cards.map((c) => c.quote).join('\n'), target, job);
  expect(res.value.cards.length).toBe(target);
  expect(new Set(res.value.cards.map((c) => c.front)).size).toBe(target);
});
test('stops on repeats and rejects unquoted answers', async () => {
  const card = { front: 'What color?', back: 'red', quote: 'a red car' };
  request.mockResolvedValue(
    ok({
      cards: [card, { ...card, front: 'Another?' }, { ...card, front: 'Bad?', back: 'green' }],
      highlights: [],
    }),
  );
  const result = await study(card.quote, 0, job);
  expect(result.value.cards).toHaveLength(1);
  expect(request).toHaveBeenCalledTimes(2);
});
test('quiz keeps IDs and original answers across batches without sending IDs', async () => {
  const cards = Array.from({ length: 25 }, (_, i) => ({ id: String(i), front: 'Q' + i, back: 'answer' + i }));
  request.mockImplementation(async (kind, batch) => {
    expect(batch.length).toBeLessThanOrEqual(10);
    expect(batch[0].id).toBeUndefined();
    return ok({ items: batch.map((_, index) => ({ index, wrong: ['a', 'b', 'c'], explanation: 'why' })) });
  });
  const res = await quiz(cards, job);
  expect(res.value.map((q) => q.cardId)).toEqual(cards.map((c) => c.id));
  expect(res.value.every((q) => q.options.includes(q.answer) && q.answer === 'answer' + q.cardId)).toBe(true);
});
test('PDF processes in order and resumes at a failed page', async () => {
  const reader = {
    readPage: async (uri, index) => (index === 3 ? { error: 'OCR_EMPTY' } : { text: String(index + 1) }),
  };
  const partial = await pages(reader, 'test', 2, 5);
  expect(partial.value.text).toBe('2\n\n3');
  expect(partial.value.next).toBe(4);
  expect(partial.value.issue).toBeTruthy();
});
test('cloud PDF uploads page images sequentially without document paths', async () => {
  const reader = {
    readHandwriting: async (uri, index) => ({ original: '', enhanced: '', preview: 'jpeg' + index }),
  };
  request.mockImplementation(async (kind, value) => ok({ text: value }));
  const result = await pages(reader, 'private', 1, 3, job);
  expect(result.value.text).toBe('jpeg0\n\njpeg1\n\njpeg2');
  expect(result.value.next).toBe(4);
});
test('continues past ten-card provider batches for the 100-card target', async () => {
  const source = Array.from({ length: 100 }, (_, i) => ({ front: 'F' + i, back: 'x' + i, quote: 'x' + i }));
  request.mockImplementation(async (k, v, t, s, { exclude }) =>
    ok({ cards: source.slice(exclude.length, exclude.length + 10), highlights: [] }),
  );
  const output = await study(source.map((c) => c.quote).join(' '), 100, job);
  expect(output.value.cards).toHaveLength(100);
  expect(request).toHaveBeenCalledTimes(10);
});
test('keeps accepted drafts when quota runs out and warns about missing sections', async () => {
  request
    .mockResolvedValueOnce(ok({ cards: [{ front: 'Color?', back: 'red', quote: 'red' }], highlights: [] }))
    .mockResolvedValueOnce({ ok: false, error: { code: 'AI_LIMIT' } });
  const output = await study('red', 25, job);
  expect(output.value.message).toContain('Incomplete');
  expect(output.value.cards).toHaveLength(1);
});
