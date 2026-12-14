const { test, expect } = require('@jest/globals');
const { measurementReview } = require('../src/features/vision/measurements');
test('ambiguous standalone nines stay visible even when every scan agrees', () => {
  const text = '3.8 9 mass, 4.9 g sample; 9.3 9 volume';
  expect(measurementReview(text, [text]).ambiguous).toEqual(['3.8 9', '9.3 9']);
});
test('only the selected span changes with source attribution', () => {
  const text = 'mass 5.1g protein ; .4g fat ; .4g sugar';
  expect(measurementReview(text, [text, 'other 6.4g fat']).options).toEqual([
    { source: 2, from: '.4', to: '6.4', label: 'g fat', text: 'mass 5.1g protein ; 6.4g fat ; .4g sugar' },
  ]);
});
test('conflicts, signs, duplicate labels and different units block replacement', () => {
  for (const scans of [
    ['3.4g fat', '2.4g fat'],
    ['2.4g fat; 3.4g fat'],
    ['2.4mg fat'],
    ['3.44g fat'],
    ['-2.4g fat'],
    ['2.4g fibre'],
  ])
    expect(measurementReview('.4g fat', scans).options).toEqual([]);
});
