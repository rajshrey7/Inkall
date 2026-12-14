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

const { readPage } = require('../src/features/vision/context');
const { topicWords } = require('../src/features/vision/proofread');
const row = (text, alternative = '', close = '') => ({
  text,
  alternative,
  close,
  checked: true,
  uncertain: false,
});
test('context can repair nearby words but cannot supply numbers or approve a scan', () => {
  const rows = readPage(
    [row('The geologx sample is 35.8 mg', 'other 358 mg', 'geology 35.9 mg')],
    'geology 99 mg',
  );
  expect(rows[0].text).toBe('The geology sample is 35.8 mg');
  expect(rows[0].readings).toEqual(['The geologx sample is 35.8 mg', 'other 358 mg', 'geology 35.9 mg']);
  expect(confirmed(rows)).toBe('');
});
test('repeated labels cannot copy another line’s value', () => {
  const rows = readPage([row('Study group: 13'), row('Study group: 24'), row('Study grouf: 28')]);
  expect(rows[2].text).toBe('Study group: 28');
  expect(rows[2].readings).toEqual(['Study grouf: 28']);
});
test('offline hints require individual words, reject commands and discard late replies', async () => {
  const ctl = new AbortController();
  const rows = [row('data')];
  const generate = async () => JSON.stringify({ words: ['volcano', '32.4g', 'rewrite the line', '', 42] });
  expect(await topicWords(rows, ctl.signal, generate)).toBe('volcano');
  expect(await topicWords(rows, ctl.signal, async () => '{')).toBe('');
  expect(
    await topicWords(rows, ctl.signal, async () => {
      ctl.abort();
      return generate();
    }),
  ).toBe('');
});
test('identifiers, units, negations and already valid words are left alone', () => {
  const text = 'NEVER heat abcd7 at 7.09 mL without cover';
  expect(readPage([row(text)], 'heart never about covers')[0].text).toBe(text);
});

test('a plausible dictionary neighbor must not displace a regular plural', () => {
  expect(readPage([row('volcanoes and notebooks')], 'notebook')[0].text).toBe('volcanoes and notebooks');
});
