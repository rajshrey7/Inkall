const { test, expect } = require('@jest/globals');
const db = require('../test/database');
test('a thousand cards can be planned, quizzed, exported and restored together', async () => {
  const { reviewRepo, backupRepo, advanced } = require('../src/db');
  const { generateQuiz } = require('../src/features/quiz/generator');
  const cards = Array.from({ length: 1000 }, (_, i) => ({
    ...db.batch.cards[0],
    front: 'Term ' + i,
    back: 'Definition ' + i,
  }));
  const saved = (await db.storage.saveGenerated({ deckName: 'Large', cards, captureId: null })).value;
  const { deckId } = saved[0];
  const now = Date.now();
  await advanced.setExam(deckId, now + 10 * 86400000);
  expect((await reviewRepo.queue(now)).value.due).toHaveLength(50);
  expect(generateQuiz(saved).value).toHaveLength(10);
  const snapshot = await backupRepo.exportJson(deckId);
  expect((await backupRepo.importJson(snapshot.value)).ok).toBe(true);
  db.restart();
  expect((await db.storage.list()).value.map((deck) => deck.cardCount)).toEqual([1000, 1000]);
}, 20000);
