const { test, expect } = require('@jest/globals');
const db = require('../test/database');
test('v3 migration preserves cards, review history, goals and states on disk', async () => {
  const { reviewRepo, progressRepo } = require('../src/db');
  await db.storage.saveGenerated({ ...db.batch, deckName: 'DSA' });
  await progressRepo.setGoal(42);
  const now = Date.now();
  const card = (await reviewRepo.queue(now)).value.due[0];
  await reviewRepo.grade(card, 3, now);
  const before = db.file.prepare('select * from card_states').all();
  db.downgrade();
  db.restart();
  expect((await db.storage.list()).value[0]).toMatchObject({
    examDate: null,
    cardCount: 2,
  });
  expect(db.file.prepare('select * from card_states').all()).toEqual(before);
  expect(db.file.prepare('select * from reviews').all()).toHaveLength(1);
  expect((await require('../src/db').progressRepo.read()).value.goal).toBe(42);
  expect(db.file.prepare('pragma user_version').get().user_version).toBe(4);
  expect(db.file.prepare('pragma foreign_key_check').all()).toEqual([]);
});
