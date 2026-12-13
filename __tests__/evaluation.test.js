const { test, expect } = require('@jest/globals');
const { scoreScans, distance } = require('../research/ocr');
const cases = require('../research/cards');
const { compare, evaluate } = require('../research/score');
const { fromNotes } = require('../src/features/generation/rules');

test('reference set contains distinct inputs and verbatim answers', () => {
  expect(new Set(cases.map((c) => c.notes)).size).toBe(cases.length);
  for (const { notes, expected } of cases) {
    for (const [front, back] of expected) {
      expect(front.length).toBeGreaterThan(5);
      expect(notes.replace(/\s+/g, ' ')).toContain(back);
    }
  }
});
test('one-to-one scoring penalizes duplicates, case errors and changed quantities', () => {
  const expected = [
    ['What is A?', '10 mV'],
    ['Who?', 'Ada'],
  ];
  const card = { front: 'Who?', back: 'Ada' };
  expect(compare(expected, [card, card, { front: 'What is A?', back: '10 MV' }])).toEqual({
    matched: 1,
    missing: [expected[0]],
    extra: [expected[1], ['What is A?', '10 MV']],
  });
  expect(compare(expected, [card, { front: 'What is\nA?', back: '10 mV' }]).matched).toBe(2);
});
test('baseline controls and reporting include abstentions separately', () => {
  const { scores, failures } = evaluate(cases, fromNotes);
  expect(scores.control.exact).toBe(scores.control.notes);
  expect(scores.skip.expected).toBe(0);
  expect(scores.total.exact + failures.length).toBe(cases.length);
  expect(evaluate(cases, () => []).scores.total.exact).toBe(scores.skip.notes);
});
test('weighted edit rates include blank reads, Unicode, case, units and insertions', () => {
  expect(distance('kitten', 'sitting')).toBe(3);
  const rows = scoreScans([
    { reference: 'A  b', original: 'A\nb', enhanced: 'A B' },
    { reference: '°C', original: '', enhanced: '°C' },
    { reference: '🧪', original: '🧪', enhanced: '🧪' },
  ]);
  expect(rows[0]).toMatchObject({ blank: 1, cer: 2 / 6, wer: 1 / 4 });
  expect(rows[1]).toMatchObject({ blank: 0, cer: 1 / 6, wer: 1 / 4 });
  expect(scoreScans([{ reference: 'A', original: 'A B C', enhanced: 'A' }])[0].wer).toBe(2);
});
test('bad or incomplete transcripts are never scored as a good scan', () => {
  for (const pages of [
    [],
    [{}],
    [{ reference: ' ', original: '', enhanced: '' }],
    [{ reference: 'a', original: 'a' }],
  ]) {
    expect(() => scoreScans(pages)).toThrow();
  }
});
