import { count, desc, eq, getTableColumns, sql } from 'drizzle-orm';
import type { ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite';
import type { AppErrorCode, Result } from '../../core';
import { cards, cardStates, decks } from '../schema';
import type {
  CardRepository,
  DeckRepository,
  GeneratedBatch,
  StoredCard,
} from './index';

type Connection = Pick<ExpoSQLiteDatabase, 'select' | 'insert' | 'update'>;

class StorageError extends Error {
  constructor(readonly code: AppErrorCode) {
    super(code);
  }
}

async function run<T>(operation: () => T): Promise<Result<T>> {
  try {
    return { ok: true, value: operation() };
  } catch (error) {
    if (error instanceof StorageError)
      return { ok: false, error: { code: error.code } };
    const full = /SQLITE_FULL|disk is full/i.test(String(error));
    return {
      ok: false,
      error: { code: full ? 'DISK_FULL' : 'STORAGE_FAILED' },
    };
  }
}

function findDeck(db: Connection, id: string) {
  const deck = db.select().from(decks).where(eq(decks.id, id)).get();
  if (!deck) throw new StorageError('DECK_NOT_FOUND');
  return deck;
}

function createDeck(db: Connection, id: string, name: string, now: number) {
  const deck = { id, name: name.trim(), createdAt: now, updatedAt: now };
  if (!deck.name) throw new StorageError('INVALID_DECK_NAME');
  const result = db
    .insert(decks)
    .values(deck)
    .onConflictDoNothing({ target: decks.name })
    .run();
  if (!result.changes) throw new StorageError('DECK_NAME_TAKEN');
  return deck;
}

function saveBatch(
  db: Connection,
  input: GeneratedBatch,
  nextId: () => string,
) {
  if (
    !input.cards.length ||
    input.cards.some((card) => !card.front.trim() || !card.back.trim())
  ) {
    throw new StorageError('INVALID_CARDS');
  }
  const now = Date.now();
  const deck =
    'deckId' in input
      ? findDeck(db, input.deckId)
      : createDeck(db, nextId(), input.deckName, now);
  const saved: StoredCard[] = [];
  for (const draft of input.cards) {
    const card = {
      ...draft,
      id: nextId(),
      deckId: deck.id,
      captureId: input.captureId,
    };
    const result = db
      .insert(cards)
      .values({ ...card, createdAt: now })
      .onConflictDoNothing({
        target: [cards.deckId, cards.type, cards.front, cards.back],
      })
      .run();
    if (!result.changes) continue;
    db.insert(cardStates).values({ cardId: card.id, due: now }).run();
    saved.push(card);
  }
  if (saved.length)
    db.update(decks).set({ updatedAt: now }).where(eq(decks.id, deck.id)).run();
  return saved;
}

function listDecks(db: Connection) {
  return db
    .select({ ...getTableColumns(decks), cardCount: count(cards.id) })
    .from(decks)
    .leftJoin(cards, eq(cards.deckId, decks.id))
    .groupBy(decks.id)
    .orderBy(desc(decks.updatedAt), decks.name)
    .all();
}

export function createRepositories(
  getDatabase: () => ExpoSQLiteDatabase,
  nextId: () => string,
): DeckRepository & CardRepository {
  return {
    create: (name) =>
      run(() => createDeck(getDatabase(), nextId(), name, Date.now())),
    list: () => run(() => listDecks(getDatabase())),
    listByDeck: (deckId) =>
      run(() => {
        const db = getDatabase();
        findDeck(db, deckId);
        return db
          .select()
          .from(cards)
          .where(eq(cards.deckId, deckId))
          .orderBy(cards.createdAt, sql`rowid`)
          .all();
      }),
    saveGenerated: (input) =>
      run(() =>
        getDatabase().transaction((tx) => saveBatch(tx, input, nextId), {
          behavior: 'immediate',
        }),
      ),
  };
}
