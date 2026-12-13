import { eq, sql } from 'drizzle-orm';
import type { ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite';
import { cards, cardStates, decks } from '../schema';
import { type Backup, parseBackup } from '../../features/backup/format';
import { run, StorageError } from './result';
type Tx = Pick<ExpoSQLiteDatabase, 'select' | 'insert'>;
function serialize(tx: Tx, id: string) {
  const deck = tx.select().from(decks).where(eq(decks.id, id)).get();
  if (!deck) throw new StorageError('DECK_NOT_FOUND');
  const rows = tx
    .select({ card: cards, state: cardStates })
    .from(cards)
    .leftJoin(cardStates, eq(cards.id, cardStates.cardId))
    .where(eq(cards.deckId, id))
    .orderBy(cards.createdAt, sql`cards.rowid`)
    .all();
  const entries = rows.map(({ card, state }) => {
    if (!state) throw new StorageError('INVALID_BACKUP');
    const { front, back, source, type, createdAt, suspended } = card;
    const schedule = { ...state, cardId: undefined };
    return { front, back, source, type, createdAt, suspended, schedule };
  });
  const value = JSON.stringify({
    format: 'inkall.deck',
    version: 1,
    name: deck.name,
    examDate: deck.examDate,
    cards: entries,
  });
  if (!parseBackup(value).ok) throw new StorageError('INVALID_BACKUP');
  return value;
}
function restore(tx: Tx, backup: Backup, id: () => string) {
  const deckId = id(),
    now = Date.now();
  let name = backup.name.trim(),
    copy = 1;
  while (tx.select({ id: decks.id }).from(decks).where(eq(decks.name, name)).get()) {
    name = backup.name.trim() + ' (copy ' + copy++ + ')';
  }
  tx.insert(decks)
    .values({ id: deckId, name, examDate: backup.examDate, createdAt: now, updatedAt: now })
    .run();
  for (const { schedule, ...card } of backup.cards) {
    const cardId = id();
    tx.insert(cards)
      .values({ ...card, id: cardId, deckId, captureId: null })
      .run();
    tx.insert(cardStates)
      .values({ ...schedule, cardId })
      .run();
  }
  return { name, deckId };
}
export function createBackupRepo(db: () => ExpoSQLiteDatabase, id: () => string) {
  return {
    exportJson: (deckId: string) => run(() => db().transaction((tx) => serialize(tx, deckId))),
    importJson: (text: string) =>
      run(() => {
        const result = parseBackup(text);
        if (!result.ok) throw new StorageError('INVALID_BACKUP');
        return db().transaction((tx) => restore(tx, result.value, id), { behavior: 'immediate' });
      }),
  };
}
