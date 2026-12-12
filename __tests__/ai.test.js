const { test, expect } = require('@jest/globals');
const { generate } = require('../src/features/generation/generate');
const notes = 'Leaves absorb carbon dioxide.';
const signal = { aborted: false };
test('accepts only unique questions with answers in the source', async () => {
  const card = { question: 'What do leaves absorb?', answer: 'carbon dioxide' };
  const complete = async () =>
    JSON.stringify({
      cards: [
        card,
        card,
        { question: 'Why?', answer: 'unrelated' },
        null,
        { answer: '' },
      ],
    });
  const result = await generate(notes, { complete }, signal);
  expect(result.value.cards).toEqual([
    { front: card.question, back: card.answer, source: 'llm' },
  ]);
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
    expect(result.value.cards[0].back).toBe('dioxide');
    expect(
      (await generate(notes, { complete }, { aborted: true })).error.code,
    ).toBe('CANCELLED');
    expect(
      (await generate(notes.repeat(90), { complete }, signal)).error.code,
    ).toBe('AI_LIMIT');
  }
});
