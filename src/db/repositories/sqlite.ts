import { and, ne, count, desc, eq, getTableColumns, sql } from 'drizzle-orm';
import type { ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite';
import { run, StorageError } from './result';
import { createInitialState } from '../../features/srs';
import { captures, cards, cardStates, decks } from '../schema';
import type { CardRepository, DeckRepository, GeneratedBatch, StoredCard } from './index';

type Connection = Pick<ExpoSQLiteDatabase, 'select' | 'insert' | 'update'>;

function findDeck(db: Connection, id: string) {
  const deck = db.select().from(decks).where(eq(decks.id, id)).get();
  if (!deck) throw new StorageError('DECK_NOT_FOUND');
  return deck;
}

function createDeck(db: Connection, id: string, name: string, now: number) {
  const deck = { id, examDate: null, name: name.trim(), createdAt: now, updatedAt: now };
  if (!deck.name) throw new StorageError('INVALID_DECK_NAME');
  const result = db.insert(decks).values(deck).onConflictDoNothing({ target: decks.name }).run();
  if (!result.changes) throw new StorageError('DECK_NAME_TAKEN');
  return deck;
}

function saveBatch(db: Connection, input: GeneratedBatch, nextId: () => string) {
  if (!input.cards.length || input.cards.some((card) => !card.front.trim() || !card.back.trim())) {
    throw new StorageError('INVALID_CARDS');
  }
  const now = Date.now();
  const deck = 'deckId' in input ? findDeck(db, input.deckId) : createDeck(db, nextId(), input.deckName, now);
  if (input.captureId !== null && !db.select({id: captures.id}).from(captures).where(and(eq(captures.id,input.captureId),eq(captures.deckId,deck.id))).get())
    throw new StorageError("CAPTURE_NOT_FOUND");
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
    db.insert(cardStates)
      .values(createInitialState(card.id, new Date(now)))
      .run();
    saved.push(card);
  }
  if (saved.length) db.update(decks).set({ updatedAt: now }).where(eq(decks.id, deck.id)).run();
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

function rename(db: Connection, id: string, input: string) {
  const name = input.trim();
  if (!name) throw new StorageError('INVALID_DECK_NAME');
  findDeck(db, id);
  if (
    db
      .select()
      .from(decks)
      .where(and(eq(decks.name, name), ne(decks.id, id)))
      .get()
  )
    throw new StorageError('DECK_NAME_TAKEN');
  db.update(decks).set({ name, updatedAt: Date.now() }).where(eq(decks.id, id)).run();
}

function editCard(db: Connection, id: string, input: Pick<StoredCard, 'front' | 'back'>) {
  const front = input.front.trim(),
    back = input.back.trim();
  if (!front || !back) throw new StorageError('INVALID_CARDS');
  const card = db.select().from(cards).where(eq(cards.id, id)).get();
  if (!card) throw new StorageError('CARD_NOT_FOUND');
  const duplicate = db
    .select()
    .from(cards)
    .where(
      and(
        eq(cards.deckId, card.deckId),
        eq(cards.type, card.type),
        eq(cards.front, front),
        eq(cards.back, back),
        ne(cards.id, id),
      ),
    )
    .get();
  if (duplicate) throw new StorageError('CARD_TAKEN');
  db.update(cards).set({ front, back, source: 'manual' }).where(eq(cards.id, id)).run();
  db.update(decks).set({ updatedAt: Date.now() }).where(eq(decks.id, card.deckId)).run();
}

function listCards(db: Connection, deckId: string) {
  findDeck(db, deckId);
  return db
    .select()
    .from(cards)
    .where(eq(cards.deckId, deckId))
    .orderBy(cards.createdAt, sql`rowid`)
    .all();
}
export function createRepositories(
  getDatabase: () => ExpoSQLiteDatabase,
  nextId: () => string,
): DeckRepository & CardRepository {
  return {
    rename: (id, name) => run(() => getDatabase().transaction((tx) => rename(tx, id, name))),
    editCard: (id, draft) => run(() => getDatabase().transaction((tx) => editCard(tx, id, draft))),
    removeDeck: (id) =>
      run(() => {
        if (!getDatabase().delete(decks).where(eq(decks.id, id)).run().changes)
          throw new StorageError('DECK_NOT_FOUND');
      }),
    removeCard: (id) =>
      run(() =>
        getDatabase().transaction((tx) => {
          const card = tx.select().from(cards).where(eq(cards.id, id)).get();
          if (!card) throw new StorageError('CARD_NOT_FOUND');
          tx.delete(cards).where(eq(cards.id, id)).run();
          tx.update(decks).set({ updatedAt: Date.now() }).where(eq(decks.id, card.deckId)).run();
        }),
      ),
    create: (name) => run(() => createDeck(getDatabase(), nextId(), name, Date.now())),
    list: () => run(() => listDecks(getDatabase())),
    listByDeck: (deckId) => run(() => listCards(getDatabase(), deckId)),
    saveGenerated: (input) =>
      run(() =>
        getDatabase().transaction((tx) => saveBatch(tx, input, nextId), {
          behavior: 'immediate',
        }),
      ),
  };
}
