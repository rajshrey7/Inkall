const { test, expect, jest: runner } = require('@jest/globals');
runner.mock('expo-file-system', () => ({}));
const { selection, editLine, confirmed } = require('../src/features/vision/service');
const { suggestions } = require('../src/features/vision/spelling');
test('two opposite corners work in either direction and require a real selection', () => {
  const a = { x: 0.8, y: 0.2 },
    b = { x: 0.1, y: 0.9 };
  expect(selection([])).toEqual([0, 0, 1, 1]);
  expect(selection([a])).toBeUndefined();
  expect(selection([a, b])).toEqual([0.1, 0.2, 0.8, 0.9]);
  expect(selection([b, a])).toEqual(selection([a, b]));
  expect(selection([b, b])).toBeUndefined();
  expect(selection([a, { x: 2, y: 0.4 }])).toBeUndefined();
});
test('approval is per line and any edit requires another check', () => {
  const rows = [{ text: '  First ', checked: true }, { text: 'skipped' }, { text: 'Last', checked: true }];
  expect(confirmed(rows)).toBe('First\nLast');
  expect(confirmed([editLine(rows[0], 'changed')])).toBe('');
});
test('spelling offers only words from checked lines and leaves numbers and ties alone', () => {
  const rows = [
    { text: 'basket sample', checked: true },
    { text: 'tested', checked: false },
  ];
  expect(suggestions('baskat 4.19g', rows)).toEqual([
    { word: 'baskat', replacement: 'basket', text: 'basket 4.19g' },
  ]);
  expect(suggestions('baskat3 testet', rows)).toEqual([]);
  expect(suggestions('baskat', [...rows, { text: 'baskit', checked: true }])).toEqual([]);
});
