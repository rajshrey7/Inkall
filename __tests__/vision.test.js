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

const { measurements } = require('../src/features/vision/measurements');
const { alignWords, joinFragments } = require('../src/features/vision/evidence');
test('detail can propose a unit but cannot approve it or hide any source', () => {
  const [entry] = readPage([{ ...row('mass 8.49', 'mass 849', 'mass 8.4'), detail: 'mass 8.4g' }]);
  expect(entry.readings).toEqual(['mass 8.49', 'mass 849', 'mass 8.4', 'mass 8.4g']);
  expect(entry.text).toBe('mass 8.4g');
  expect(entry.changes).toEqual([{ from: '8.49', to: '8.4g', source: 4 }]);
  expect(confirmed([entry])).toBe('');
  expect(measurements('mass 8.4 9', ['mass 8.4 g']).text).toBe('mass 8.4 g');
});
test('reject conflicting units, shifted measurements, signed numbers and grouped digits', () => {
  for (const input of ['8.49 kg', '8.49%', '-8.49', '1,008.49', '18.49', '3.2 8.49']) {
    expect(measurements(input, ['8.4g', '008.4g']).text).toBe(input);
  }
  expect(measurements('8.49', ['8.4g', '8.4 mg']).changes).toEqual([]);
  expect(measurements('8.49', ['8.4']).changes).toEqual([]);
});
test('match words after omissions and refuse ties', () => {
  const known = (w) => ['difference', 'cart', 'cast'].includes(w);
  expect(alignWords('The diffrence is small', ['The main difference is small'], known)).toBe(
    'The difference is small',
  );
  expect(alignWords('catt', ['cart', 'cast'], known)).toBe('catt');
});
test('join only supported fragments without swallowing negations', () => {
  expect(joinFragments('the alpha bet is not able', ['the alphabet is notable'], () => false)).toBe(
    'the alphabet is not able',
  );
  expect(joinFragments('alpha bet', [], () => false)).toBe('alpha bet');
});

test('a long term in the fourth view can recover two damaged word ends only on this page', () => {
  const damaged = row('The xransportatiox');
  const [fixed] = readPage([damaged, { ...row('air', 'land', 'sea'), detail: 'transportation' }]);
  expect(fixed.text).toBe('The transportation');
  expect(fixed.readings).toEqual([damaged.text]);
  expect(fixed.uncertain).toBe(true);
  expect(confirmed([fixed])).toBe('');
  expect(readPage([damaged])[0].text).toBe(damaged.text);
});
test('long-word repairs retain case and avoid alphanumeric identifiers', () => {
  const [item] = readPage([row('Commxnicatxon COMMxNICATXON commxnicatxon7 31.2 mg')]);
  expect(item.text).toBe('Communication COMMxNICATXON commxnicatxon7 31.2 mg');
});
test('two aligned readings support an uncertain word while conflicting valid words block it', () => {
  const [item] = readPage([row('The glxcxse', 'An glucosx', 'My glucosx')]);
  expect(item.text).toBe('The glucose');
  const known = (w) => ['glucose', 'starch'].includes(w);
  const resolve = (w) => (w === 'glucosx' ? 'glucose' : w);
  expect(alignWords('glxcxse', ['glucosx'], known, resolve)).toBe('glxcxse');
  expect(alignWords('glxcxse', ['glucosx', 'glucosx', 'starch'], known, resolve)).toBe('glxcxse');
});
test('edit distance preserves insertion deletion substitution and empty-string costs', () => {
  const { distance } = require('../src/features/vision/spelling');
  expect(distance('kitten', 'sitting')).toBe(3);
  expect(distance('', 'ink')).toBe(3);
  expect(distance('ink', '')).toBe(3);
  expect(distance('ink', 'ink')).toBe(0);
});

const { wordChoices } = require('../src/features/vision/wordChoices');
function frames(path) {
  return [...path].flatMap((c) =>
    Array.from({ length: 27 }, (_, i) => Number(i === (c === '_' ? 0 : c.charCodeAt(0) - 96))),
  );
}
test('word search requires a blank between identical letters and rejects unusable evidence', () => {
  const find = (text, scores) => wordChoices(text, scores, ['letter'], (w) => w === 'letter');
  expect(find('lexter', frames('let_ter'))).toEqual(['letter']);
  expect(find('lexter', frames('letter'))).toEqual([]);
  for (const text of ['letter', '3.54', 'two terms', 'term!'])
    expect(find(text, frames('let_ter'))).toEqual([]);
  for (const scores of [[1], Array(27).fill(NaN), frames('_'.repeat(81))])
    expect(find('lexter', scores)).toEqual([]);
});
test('a word candidate stays optional and selecting it resets confirmation', () => {
  const source = row('lexter');
  const [result] = readPage([{ ...source, word: 'lexter', letters: frames('let_ter') }]);
  expect(result.wordOptions).toContain('letter');
  expect(result.letters).toBeUndefined();
  expect(result.text).toBe(readPage([source])[0].text);
  expect(confirmed([editLine({ ...result, checked: true }, 'letter')])).toBe('');
});

test('full-line visual recovery requires corroboration and keeps the original and numbers', () => {
  const raw = { ...row('3.6 g prokin'), spans: { prokin: frames('protein') } };
  const [alone] = readPage([raw]);
  expect(alone.text).toBe(raw.text);
  expect(alone.visualHints).toEqual([{ from: 'prokin', to: 'protein' }]);
  const [fixed] = readPage([raw, row('protein content')]);
  expect(fixed.text).toBe('3.6 g protein');
  expect(fixed.readings[0]).toBe(raw.text);
  expect(fixed.spans).toBeUndefined();
  expect(fixed.checked).toBe(false);
  expect(fixed.uncertain).toBe(true);
});
test('visual recovery respects custom terms and repeated or malformed evidence', () => {
  const raw = { ...row('3.6 g prokin'), spans: { prokin: frames('protein') } };
  const other = row('protein content');
  expect(readPage([raw, other], 'prokin')[0].text).toBe(raw.text);
  for (const r of [
    { ...raw, text: 'prokin prokin' },
    { ...raw, spans: { prokin: [NaN] } },
  ])
    expect(readPage([r, other])[0].text).toBe(r.text);
});
