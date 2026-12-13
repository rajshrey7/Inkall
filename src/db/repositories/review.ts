import { recordStudy } from './progress';
import { and, eq, gt, lte, sql } from 'drizzle-orm';
import type { ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite';
import { scheduleReview, type Grade } from '../../features/srs';
import { cards, cardStates, decks, reviews } from '../schema';
import { run, StorageError } from './result';

export interface ReviewCard {
  id: string;
  reps: number;
  front: string;
  back: string;
  deck: string;
}

function loadQueue(db: ExpoSQLiteDatabase, now: number) {
  const active = eq(cards.suspended, 0);
  const due = db
    .select({
      id: cards.id,
      reps: cardStates.reps,
      front: cards.front,
      back: cards.back,
      deck: decks.name,
    })
    .from(cardStates)
    .innerJoin(cards, eq(cardStates.cardId, cards.id))
    .innerJoin(decks, eq(decks.id, cards.deckId))
    .where(and(active, lte(cardStates.due, now)))
    .orderBy(cardStates.due, sql`cards.rowid`)
    .all();
  const next = db
    .select({ due: cardStates.due })
    .from(cardStates)
    .innerJoin(cards, eq(cardStates.cardId, cards.id))
    .where(and(active, gt(cardStates.due, now)))
    .orderBy(cardStates.due)
    .limit(1)
    .get();
  return { due, nextDue: next?.due ?? null };
}

function currentState(tx: Pick<ExpoSQLiteDatabase, 'select'>, item: ReviewCard, now: number) {
  const row = tx
    .select({ previous: cardStates })
    .from(cardStates)
    .innerJoin(cards, eq(cards.id, cardStates.cardId))
    .where(
      and(
        eq(cards.id, item.id),
        eq(cards.front, item.front),
        eq(cards.back, item.back),
        eq(cards.suspended, 0),
        eq(cardStates.reps, item.reps),
        lte(cardStates.due, now),
      ),
    )
    .get();
  if (!row) throw new StorageError('REVIEW_STALE');
  return row.previous;
}

export function createReviewRepository(getDatabase: () => ExpoSQLiteDatabase, nextId: () => string) {
  return {
    queue: (now: number) => run(() => loadQueue(getDatabase(), now)),
    grade: (item: ReviewCard, rating: Grade, now: number) =>
      run(() =>
        getDatabase().transaction(
          (tx) => {
            const previous = currentState(tx, item, now);
            return saveGrade(tx, previous, rating, now, nextId());
          },
          { behavior: 'immediate' },
        ),
      ),
  };
}

export function saveGrade(
  tx: Pick<ExpoSQLiteDatabase, 'insert' | 'update'>,
  previous: typeof cardStates.$inferSelect,
  rating: Grade,
  now: number,
  id: string,
) {
  const next = scheduleReview(previous, rating, new Date(now));
  tx.update(cardStates).set(next).where(eq(cardStates.cardId, previous.cardId)).run();
  tx.insert(reviews)
    .values({
      id,
      cardId: previous.cardId,
      rating,
      reviewedAt: now,
      prevState: JSON.stringify(previous),
      nextState: JSON.stringify(next),
    })
    .run();
  recordStudy(tx, now);
  return next;
}
