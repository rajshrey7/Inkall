const { test, expect } = require('@jest/globals');
const { generate } = require('../src/features/generation/generate');
const notes = 'Leaves absorb carbon dioxide.';
const signal = { aborted: false };
test('accepts only unique questions with answers in the source', async () => {
  const card = { question: 'What do leaves absorb?', answer: 'carbon dioxide' };
  const complete = async () =>
    JSON.stringify({
      cards: [card, card, { question: 'Why?', answer: 'unrelated' }, null, { answer: '' }],
    });
  const result = await generate(notes, { complete }, signal);
  expect(result.value.cards).toEqual([{ front: card.question, back: card.answer, source: 'llm' }]);
});
test('AI failure falls back explicitly, while cancel and excess input produce no cards', async () => {
  for (const complete of [
    async () => '{',
    async () => {
      throw Error('model failed');
    },
    async () => '{"cards":[]}',
  ]) {
    const result = await generate(notes, { complete }, signal);
    expect(result.value.message).toContain('rule-based');
    expect(result.value.cards[0].back).toBe('carbon dioxide');
    expect((await generate(notes, { complete }, { aborted: true })).error.code).toBe('CANCELLED');
    expect((await generate(notes.repeat(90), { complete }, signal)).error.code).toBe('AI_LIMIT');
  }
});

test('accepts both sourced answers from the stack and queue generation smoke test', async () => {
  const { parseAI } = require('../src/features/generation/generate');
  const cards = parseAI(
    JSON.stringify({
      cards: [
        {
          question: 'What order does a stack store elements?',
          answer: 'last-in, first-out',
        },
        {
          question: 'What order does a queue store elements?',
          answer: 'first-in, first-out',
        },
      ],
    }),
    'A stack stores elements in last-in, first-out order. A queue stores elements in first-in, first-out order.',
  );
  expect(cards).toHaveLength(2);
});
test('filters questions that mix subjects, leak answers, change negation or use partial words', () => {
  const { parseAI } = require('../src/features/generation/generate');
  const notes = 'Roots absorb water. Leaves absorb carbon dioxide. A cactus does not need daily watering.';
  const pairs = [
    ['What do leaves absorb?', 'water'],
    ['What do roots absorb?', 'wat'],
    ['What absorbs water?', 'water'],
    ['What does it absorb?', 'water'],
    ['What does a cactus need?', 'daily watering'],
    ['What do roots absorb?', 'water'],
  ];
  const cards = parseAI(
    JSON.stringify({ cards: pairs.map(([question, answer]) => ({ question, answer })) }),
    notes,
  );
  expect(cards).toEqual([{ front: 'What do roots absorb?', back: 'water', source: 'llm' }]);
});
