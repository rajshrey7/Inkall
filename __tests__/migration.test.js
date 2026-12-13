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

test('first launch initializes all tables and a second open leaves the first deck intact', async () => {
  const dbModule = require('../src/db');
  expect((await dbModule.advanced.readSetting('reminderMinute')).ok).toBe(true);
  const tables = db.file
    .prepare("select name from sqlite_master where type='table'")
    .all()
    .map((t) => t.name);
  expect(tables).toEqual(
    expect.arrayContaining([
      'cards',
      'decks',
      'captures',
      'card_states',
      'reviews',
      'settings',
      'study_days',
      'quizzes',
      'quiz_questions',
      'quiz_attempts',
      'jobs',
      'model_assets',
    ]),
  );
  const created = await db.storage.create('First');
  db.restart();
  expect((await db.storage.list()).value).toEqual([{ ...created.value, cardCount: 0 }]);
  expect(db.file.prepare('pragma integrity_check').get().integrity_check).toBe('ok');
});
