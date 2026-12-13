const { test, expect } = require('@jest/globals');
const db = require('../test/database');
test('backup preserves Unicode, exam date and FSRS states across restarts with new IDs', async () => {
  const { backupRepo, reviewRepo, advanced } = require('../src/db');
  const saved = await db.storage.saveGenerated({ ...db.batch, deckName: 'परीक्षा' });
  const deckId = saved.value[0].deckId;
  const now = Date.now();
  await reviewRepo.grade((await reviewRepo.queue(now)).value.due[0], 3, now);
  await advanced.setExam(deckId, now + 500000000);
  const text = (await backupRepo.exportJson(deckId)).value;
  expect(text).not.toContain(deckId);
  const copy = (await backupRepo.importJson(text)).value;
  expect(copy.name).toBe('परीक्षा (copy 1)');
  expect(copy.deckId).not.toBe(deckId);
  db.restart();
  const again = await require('../src/db').backupRepo.exportJson(copy.deckId);
  expect(JSON.parse(again.value)).toEqual({ ...JSON.parse(text), name: copy.name });
  expect(db.file.prepare('pragma foreign_key_check').all()).toEqual([]);
});
test('unknown versions, invalid states, duplicates and failed writes cannot leave partial decks', async () => {
  const { backupRepo } = require('../src/db');
  const id = (await db.storage.saveGenerated({ ...db.batch, deckName: 'Test' })).value[0].deckId;
  const text = (await backupRepo.exportJson(id)).value;
  const data = JSON.parse(text);
  for (const bad of [
    '[',
    text.replace('"version":1', '"version":9'),
    text.replace('"reps":0', '"reps":-1'),
    JSON.stringify({ ...data, cards: [...data.cards, ...data.cards] }),
  ]) {
    expect((await backupRepo.importJson(bad)).error.code).toBe('INVALID_BACKUP');
  }
  db.file.exec("CREATE TRIGGER fail BEFORE INSERT ON card_states BEGIN SELECT RAISE(ABORT,'fail'); END");
  expect((await backupRepo.importJson(text)).ok).toBe(false);
  expect((await db.storage.list()).value).toHaveLength(1);
});
