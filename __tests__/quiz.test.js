const { test, expect } = require('@jest/globals');
const { generateQuiz, score } = require('../src/features/quiz/generator');
const { makeQuiz } = require('../src/features/quiz/optional');
const cards = Array.from({ length: 8 }, (_, i) => ({
  id: String(i),
  front: 'Term ' + i,
  back: 'Definition ' + i,
}));
test('ten questions from eight cards use three formats and valid distinct options', () => {
  const qs = generateQuiz(cards, () => 0.6).value;
  expect(qs).toHaveLength(10);
  expect(new Set(qs.map((q) => q.kind)).size).toBe(3);
  expect(new Set(qs.map((q) => q.cardId + q.kind)).size).toBe(10);
  for (const q of qs.filter((q) => q.kind === 'mcq')) {
    expect(q.options).toContain(q.answer);
    expect(new Set(q.options).size).toBe(4);
    expect(q.options.every((a) => cards.some((c) => c.back === a))).toBe(true);
  }
  expect(
    score(
      qs,
      qs.map((q) => ' ' + q.answer.toUpperCase()),
    ).ratio,
  ).toBe(1);
  expect(score(qs, []).missed).toHaveLength(8);
});
test('sparse decks work without a model and can optionally add alternatives', async () => {
  const { signal } = new AbortController();
  const one = cards.slice(0, 1);
  expect(generateQuiz([]).ok).toBe(false);
  expect(
    (
      await makeQuiz(one, signal, async () => {
        throw Error();
      })
    ).value[0].kind,
  ).toBe('fill');
  expect(
    (await makeQuiz(one, signal, async () => '{"choices":["A","B","C"]}')).value[0].options,
  ).toHaveLength(4);
  expect((await makeQuiz([{ ...one[0], suspended: 1 }], signal)).ok).toBe(false);
});
test('prefers related choices and excludes mismatched answer types and ambiguous prompts', () => {
  const facts = [
    ['What is the capital of India?', 'New Delhi'],
    ['What is the capital of France?', 'Paris'],
    ['What is the capital of Japan?', 'Tokyo'],
    ['What is the capital of Italy?', 'Rome'],
    ['What is the area of India?', '3287263 km'],
    ['What is a stack?', 'LIFO'],
    ['Which one?', 'A'],
    ['Which one?', 'B'],
  ];
  const qs = generateQuiz(
    facts.map(([front, back], i) => ({ id: String(i), front, back })),
    () => 0.999,
  ).value;
  expect(qs[0].options.sort()).toEqual(['New Delhi', 'Paris', 'Rome', 'Tokyo']);
  expect(qs.some((q) => q.prompt.includes('Which one'))).toBe(false);
  expect(qs.find((q) => q.cardId === '4').kind).toBe('fill');
});
