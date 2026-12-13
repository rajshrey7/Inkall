const { test, expect } = require('@jest/globals');
const db = require('../test/database');
test('capture metadata stays within its deck and removal keeps the saved cards', async () => {
  const repo = require('../src/db').captureRepo;
  const deckId = (await db.storage.create('One')).value.id;
  const other = (await db.storage.create('Two')).value.id;
  const { id } = (
    await repo.create({
      deckId,
      imagePath: 'cache-file',
      ocrText: null,
      editedText: null,
      ocrConfidence: null,
    })
  ).value;
  expect((await repo.edit(id, deckId, 'revised')).ok).toBe(true);
  expect((await repo.list(deckId)).value[0].editedText).toBe('revised');
  const input = { ...db.batch, deckId, captureId: id };
  expect((await db.storage.saveGenerated({ ...input, deckId: other })).error.code).toBe('CAPTURE_NOT_FOUND');
  expect((await db.storage.saveGenerated(input)).ok).toBe(true);
  expect((await repo.remove(id, other)).ok).toBe(false);
  expect((await repo.remove(id, deckId)).ok).toBe(true);
  expect((await repo.list(deckId)).value).toEqual([]);
  expect((await db.storage.listByDeck(deckId)).value.map((c) => c.captureId)).toEqual([null, null]);
});
