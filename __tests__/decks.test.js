const { test, expect } = require('@jest/globals');
const db = require('../test/database');
const { batch, restart } = db;
test('reopens the same database and restores cards, deck counts and new review states', async () => {
  expect(await db.storage.list()).toEqual({ ok: true, value: [] });
  const saved = await db.storage.saveGenerated({
    ...batch,
    deckName: '  DSA  ',
  });
  expect(saved.ok).toBe(true);
  const { deckId } = saved.value[0];
  restart();
  const decks = await db.storage.list();
  expect(decks.value).toMatchObject([
    { name: 'DSA', id: deckId, cardCount: 2 },
  ]);
  expect((await db.storage.listByDeck(deckId)).value).toMatchObject(
    saved.value,
  );
  const states = db.file.prepare('SELECT * FROM card_states').all();
  expect(states).toHaveLength(2);
  for (const card of saved.value) {
    expect(states).toContainEqual(
      expect.objectContaining({
        card_id: card.id,
        state: 0,
        reps: 0,
        last_review: null,
        due: expect.any(Number),
      }),
    );
  }
});

test('appends to an existing deck, skipping repeats without resetting progress', async () => {
  const deckId = (await db.storage.create('DSA')).value.id;
  const saved = await db.storage.saveGenerated({ ...batch, deckId });
  db.file
    .prepare('UPDATE card_states SET reps = 5 WHERE card_id = ?')
    .run(saved.value[0].id);
  const extra = { ...batch.cards[0], front: 'Another question' };
  const updated = await db.storage.saveGenerated({
    ...batch,
    deckId,
    cards: [...batch.cards, extra],
  });
  expect(updated.value).toMatchObject([extra]);
  expect(await db.storage.saveGenerated({ ...batch, deckId })).toEqual({
    ok: true,
    value: [],
  });
  expect(
    db.file.prepare('SELECT sum(reps) AS reps FROM card_states').get().reps,
  ).toBe(5);
  await db.storage.saveGenerated({ ...batch, deckName: 'Other' });
  expect((await db.storage.listByDeck(deckId)).value).toHaveLength(3);
  expect((await db.storage.list()).value).toHaveLength(2);
});

test('rejects missing decks, duplicate names and empty submissions', async () => {
  await db.storage.create('DSA');
  for (const [input, code] of [
    [{ ...batch, deckId: 'gone' }, 'DECK_NOT_FOUND'],
    [{ ...batch, deckName: 'dsa' }, 'DECK_NAME_TAKEN'],
    [{ ...batch, deckName: '   ' }, 'INVALID_DECK_NAME'],
    [{ ...batch, deckName: 'Empty', cards: [] }, 'INVALID_CARDS'],
  ]) {
    expect(await db.storage.saveGenerated(input)).toEqual({
      ok: false,
      error: { code },
    });
  }
  expect((await db.storage.list()).value).toMatchObject([
    { name: 'DSA', cardCount: 0 },
  ]);
});

test('rolls back the deck and both cards if the second state fails, then allows retry', async () => {
  await db.storage.list();
  db.file.exec(`CREATE TRIGGER fail_state BEFORE INSERT ON card_states
    WHEN (SELECT count(*) FROM card_states) = 1
    BEGIN SELECT RAISE(ABORT, 'fail second state'); END`);
  expect(
    (await db.storage.saveGenerated({ ...batch, deckName: 'DSA' })).ok,
  ).toBe(false);
  restart();
  expect((await db.storage.list()).value).toEqual([]);
  expect(db.file.prepare('SELECT * FROM cards').all()).toEqual([]);
  expect(db.file.prepare('SELECT * FROM card_states').all()).toEqual([]);
  db.file.exec('DROP TRIGGER fail_state');
  expect(
    (await db.storage.saveGenerated({ ...batch, deckName: 'DSA' })).value,
  ).toHaveLength(2);
});

test('edits preserve scheduling and prevent grading a stale prompt', async () => {
  const [first, second] = (
    await db.storage.saveGenerated({ ...batch, deckName: 'DSA' })
  ).value;
  const { reviewRepo } = require('../src/db');
  const now = Date.now();
  const [original, other] = (await reviewRepo.queue(now)).value.due;
  await reviewRepo.grade(other, 3, now);
  await db.storage.rename(first.deckId, '  Basics  ');
  expect((await db.storage.editCard(first.id, second)).error.code).toBe(
    'CARD_TAKEN',
  );
  expect(
    (await db.storage.editCard(first.id, { front: ' ', back: 'a' })).error.code,
  ).toBe('INVALID_CARDS');
  await db.storage.editCard(first.id, { front: 'Stack?', back: 'LIFO' });
  expect((await reviewRepo.grade(original, 4, now)).error.code).toBe(
    'REVIEW_STALE',
  );
  await db.storage.editCard(second.id, { front: 'Queue?', back: 'FIFO' });
  restart();
  expect((await db.storage.list()).value[0].name).toBe('Basics');
  expect(
    db.file
      .prepare('SELECT reps FROM card_states WHERE card_id=?')
      .get(second.id).reps,
  ).toBe(1);
  expect((await db.storage.listByDeck(first.deckId)).value[0].front).toBe(
    'Stack?',
  );
});
test('removal cascades only within the selected deck', async () => {
  const [first] = (
    await db.storage.saveGenerated({ ...batch, deckName: 'DSA' })
  ).value;
  await db.storage.saveGenerated({ ...batch, deckName: 'Other' });
  expect((await db.storage.rename(first.deckId, 'other')).error.code).toBe(
    'DECK_NAME_TAKEN',
  );
  expect((await db.storage.removeCard(first.id)).ok).toBe(true);
  expect((await db.storage.removeCard(first.id)).error.code).toBe(
    'CARD_NOT_FOUND',
  );
  expect((await db.storage.listByDeck(first.deckId)).value).toHaveLength(1);
  expect((await db.storage.removeDeck(first.deckId)).ok).toBe(true);
  restart();
  expect((await db.storage.list()).value).toMatchObject([
    { name: 'Other', cardCount: 2 },
  ]);
  expect(db.file.prepare('SELECT * FROM card_states').all()).toHaveLength(2);
  expect(db.file.prepare('PRAGMA foreign_key_check').all()).toEqual([]);
});

test('AI drafts persist source and reviewed text when saved through the deck service', async () => {
  const { deckService } = require('../src/features/decks');
  const saved = await deckService.save({ deckName: 'Review' }, [
    {
      front: '  What do mitochondria produce?',
      back: 'energy ',
      source: 'llm',
    },
  ]);
  expect(saved.ok).toBe(true);
  db.restart();
  const cards = await db.storage.listByDeck(saved.value[0].deckId);
  expect(cards.value).toMatchObject([
    { source: 'llm', front: 'What do mitochondria produce?', back: 'energy' },
  ]);
});
