const {
  test,
  expect,
  beforeEach,
  afterEach,
  jest: runner,
} = require('@jest/globals');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { DatabaseSync } =
  require('node:process').getBuiltinModule('node:sqlite');

let directory;
let file;
let storage;

// Run the production Drizzle queries on disk. Only bridge Expo's native calls.
runner.mock('expo', () => ({
  uuid: { v4: require('node:crypto').randomUUID },
}));
runner.mock('expo-sqlite', () => ({
  openDatabaseSync(name) {
    file = new DatabaseSync(join(directory, name));
    return {
      execSync: (statement) => file.exec(statement),
      getFirstSync: (query) => file.prepare(query).get(),
      closeSync: () => file.close(),
      withTransactionSync(operation) {
        file.exec('BEGIN');
        try {
          operation();
          file.exec('COMMIT');
        } catch (error) {
          file.exec('ROLLBACK');
          throw error;
        }
      },
      prepareSync(query) {
        const statement = file.prepare(query);
        return {
          executeSync: (params) => statement.run(...params),
          executeForRawResultSync(params) {
            statement.setReturnArrays(true);
            return { getAllSync: () => statement.all(...params) };
          },
        };
      },
    };
  },
}));

const batch = {
  captureId: null,
  cards: [
    { type: 'basic', source: 'rule', front: 'What is a stack?', back: 'LIFO' },
    { type: 'basic', source: 'rule', front: 'What is a queue?', back: 'FIFO' },
  ],
};

function restart() {
  if (file?.isOpen) file.close();
  runner.resetModules();
  storage = require('../src/db').storage;
}

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'inkall-'));
  restart();
});

afterEach(() => {
  if (file?.isOpen) file.close();
  rmSync(directory, { recursive: true, force: true });
});

test('reopens the same database and restores cards, deck counts and new review states', async () => {
  expect(await storage.list()).toEqual({ ok: true, value: [] });
  const saved = await storage.saveGenerated({ ...batch, deckName: '  DSA  ' });
  expect(saved.ok).toBe(true);
  const { deckId } = saved.value[0];
  restart();
  const decks = await storage.list();
  expect(decks.value).toMatchObject([
    { name: 'DSA', id: deckId, cardCount: 2 },
  ]);
  expect((await storage.listByDeck(deckId)).value).toMatchObject(saved.value);
  const states = file.prepare('SELECT * FROM card_states').all();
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
  const deckId = (await storage.create('DSA')).value.id;
  const saved = await storage.saveGenerated({ ...batch, deckId });
  file
    .prepare('UPDATE card_states SET reps = 5 WHERE card_id = ?')
    .run(saved.value[0].id);
  const extra = { ...batch.cards[0], front: 'Another question' };
  const updated = await storage.saveGenerated({
    ...batch,
    deckId,
    cards: [...batch.cards, extra],
  });
  expect(updated.value).toMatchObject([extra]);
  expect(await storage.saveGenerated({ ...batch, deckId })).toEqual({
    ok: true,
    value: [],
  });
  expect(
    file.prepare('SELECT sum(reps) AS reps FROM card_states').get().reps,
  ).toBe(5);
  await storage.saveGenerated({ ...batch, deckName: 'Other' });
  expect((await storage.listByDeck(deckId)).value).toHaveLength(3);
  expect((await storage.list()).value).toHaveLength(2);
});

test('rejects missing decks, duplicate names and empty submissions', async () => {
  await storage.create('DSA');
  for (const [input, code] of [
    [{ ...batch, deckId: 'gone' }, 'DECK_NOT_FOUND'],
    [{ ...batch, deckName: 'dsa' }, 'DECK_NAME_TAKEN'],
    [{ ...batch, deckName: '   ' }, 'INVALID_DECK_NAME'],
    [{ ...batch, deckName: 'Empty', cards: [] }, 'INVALID_CARDS'],
  ]) {
    expect(await storage.saveGenerated(input)).toEqual({
      ok: false,
      error: { code },
    });
  }
  expect((await storage.list()).value).toMatchObject([
    { name: 'DSA', cardCount: 0 },
  ]);
});

test('rolls back the deck and both cards if the second state fails, then allows retry', async () => {
  await storage.list();
  file.exec(`CREATE TRIGGER fail_state BEFORE INSERT ON card_states
    WHEN (SELECT count(*) FROM card_states) = 1
    BEGIN SELECT RAISE(ABORT, 'fail second state'); END`);
  expect((await storage.saveGenerated({ ...batch, deckName: 'DSA' })).ok).toBe(
    false,
  );
  restart();
  expect((await storage.list()).value).toEqual([]);
  expect(file.prepare('SELECT * FROM cards').all()).toEqual([]);
  expect(file.prepare('SELECT * FROM card_states').all()).toEqual([]);
  file.exec('DROP TRIGGER fail_state');
  expect(
    (await storage.saveGenerated({ ...batch, deckName: 'DSA' })).value,
  ).toHaveLength(2);
});
