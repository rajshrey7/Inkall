const { test, expect } = require('@jest/globals');
require('../test/database');
test('the storage runtime provides unique ids and epoch milliseconds', () => {
  const { clock, newId } = require('../src/core/runtime');
  const start = Date.now();
  expect(newId()).not.toBe(newId());
  expect(clock.now()).toBeGreaterThanOrEqual(start);
  expect(clock.now()).toBeLessThanOrEqual(Date.now());
});
