const { test, expect } = require('@jest/globals');
const { desired, reconcile } = require('../src/features/reminders/schedule');
test('deduplicates upcoming exams, reschedules changes and preserves unrelated alarms', async () => {
  const day = 86400000;
  const dates = [null, day, 3 * day, 3 * day, 7 * day];
  const wanted = desired(0, dates, 0);
  expect(wanted).toHaveLength(3);
  expect(wanted[1].when).toBe(day);
  const ids = ['other'];
  const api = {
    list: async () => ids.slice(),
    add: async (a) => ids.push(a.id),
    cancel: async (id) => ids.splice(ids.indexOf(id), 1),
  };
  await reconcile(api, wanted);
  await reconcile(api, wanted);
  expect(ids).toHaveLength(4);
  await reconcile(api, desired(60, [], 0));
  expect(ids).toEqual(['other', 'inkall.study.daily.60']);
  await reconcile(api, desired(null, dates, 0));
  expect(ids).toEqual(['other']);
});
