const { test, expect } = require('@jest/globals');
const { lineFeatures } = require('../research/ink/ranking');
test('features measure agreement and vocabulary without reading reference labels', () => {
  const scans = ['Blue sky!', 'Blue shy', 'blue sky'];
  expect(lineFeatures(scans[0], scans, (w) => w === 'blue')).toEqual([
    7, 2, 1, 4, 0, 1, 0, 0.5, 1, 0, 0, 0,
  ]);
  expect(lineFeatures('123', ['123'], () => false).every(Number.isFinite)).toBe(true);
});
