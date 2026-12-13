const { test, expect } = require('@jest/globals');
const db = require('../test/database');
const { dayKey, summarize } = require('../src/features/progress/calendar');

test('streak spans year boundary, includes yesterday until midnight and resets after a gap', () => {
  const days = [
    { day: '2026-12-31', total: 10 },
    { day: '2027-01-01', total: 1 },
    { day: '2026-12-29', total: 5 },
  ];
  expect(dayKey(new Date(2027, 0, 1, 23, 59))).toBe('2027-01-01');
  expect(summarize(days, 10, new Date(2027, 0, 1))).toMatchObject({
    streak: 2,
    today: 1,
    weekTotal: 16,
  });
  expect(summarize(days, 10, new Date(2027, 0, 2)).streak).toBe(2);
  expect(summarize(days, 10, new Date(2027, 0, 3)).streak).toBe(0);
});
test('daily counts are atomic, migrate from v2 and survive deck removal and restart', async () => {
  const { reviewRepo, progressRepo } = require('../src/db');
  const saved = await db.storage.saveGenerated({ ...db.batch, deckName: 'C' });
  const now = Date.now();
  for (const card of (await reviewRepo.queue(now)).value.due) {
    await reviewRepo.grade(card, 3, now);
    await reviewRepo.grade(card, 3, now);
  }
  expect((await progressRepo.read()).value.days[0].total).toBe(2);
  expect((await progressRepo.setGoal(0)).ok).toBe(false);
  await progressRepo.setGoal(25);
  db.downgrade();
  db.file.exec('DROP TABLE study_days; PRAGMA user_version=2;');
  db.restart();
  await db.storage.removeDeck(saved.value[0].deckId);
  db.restart();
  const reopened = require('../src/db').progressRepo;
  expect((await reopened.read()).value).toEqual({
    days: [{ day: dayKey(new Date(now)), total: 2 }],
    goal: 25,
  });
});
