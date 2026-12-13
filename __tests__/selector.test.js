const { test, expect } = require('@jest/globals');
const { train, predict } = require('../research/classifier');
const { experimental } = require('../research/selector');
const { fromNotes } = require('../src/features/generation/rules');
const { evaluate } = require('../research/score');
const rows = require('../research/phrases');
const development = require('../research/cards');
const fresh = require('../research/check');
const model = train(rows);
const run = (notes) => experimental(model, notes);

test('fitting uses six balanced classes and can be reproduced without a model file', () => {
  expect(new Set(rows.map((row) => row.text)).size).toBe(96);
  expect(model.labels).toHaveLength(6);
  for (const label of model.labels) expect(rows.filter((r) => r.label === label)).toHaveLength(16);
  expect(train([...rows])).toEqual(model);
  expect(() => train([rows[0]])).toThrow();
  expect(predict(model, 'stored for 55 hours').label).toBe('duration');
  expect(predict(model, 'stored at 45 °C').label).toBe('temperature');
});
test('language guard rejects a city even when similar phrasing is used', () => {
  expect(run('The essay was written in Python.')).toEqual([
    { front: 'Which language was the essay written in?', back: 'Python' },
  ]);
  expect(run('The essay was written in London.')).toEqual([
    { front: 'Where was the essay written?', back: 'in London' },
  ]);
});
test('manual cards, conflicts, and uncertain values are protected', () => {
  const q = 'Q: When was the seminar held?\nA: Tuesday';
  expect(run(q)).toEqual(fromNotes(q));
  expect(run('The sample was heated for 7 hours. The sample was heated for 8 hours.')).toEqual([]);
  expect(run('The mixture was heated at possibly 40 °C.')).toEqual([]);
});
test('compare both generators on the same notes without releasing experimental results to the app', () => {
  expect(new Set([...development, ...fresh].map((c) => c.notes)).size).toBe(
    development.length + fresh.length,
  );
  for (const notes of [development, fresh]) {
    const base = evaluate(notes, fromNotes),
      candidate = evaluate(notes, run);
    expect(candidate.scores.total.exact).toBeGreaterThan(base.scores.total.exact);
    for (const failure of candidate.failures)
      expect(base.failures.map((f) => f.notes)).toContain(failure.notes);
    for (const item of notes) {
      for (const card of run(item.notes)) expect(item.notes.replace(/\s+/gu, ' ')).toContain(card.back);
    }
  }
});
