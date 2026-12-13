import { earlyEligible } from '../../features/srs/planner';
import { readPlans } from './plan';
import { recordStudy } from './progress';
import { and, eq, inArray } from 'drizzle-orm';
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
  const { ids, nextDue } = readPlans(db, new Date(now));
  const found = new Map<string, ReviewCard>();
  for (let i = 0; i < ids.length; i += 400) {
    const rows = db
      .select({ id: cards.id, reps: cardStates.reps, front: cards.front, back: cards.back, deck: decks.name })
      .from(cardStates)
      .innerJoin(cards, eq(cardStates.cardId, cards.id))
      .innerJoin(decks, eq(decks.id, cards.deckId))
      .where(inArray(cards.id, ids.slice(i, i + 400)))
      .all();
    for (const row of rows) found.set(row.id, row);
  }
  return { due: ids.map((id) => found.get(id)!), nextDue };
}

function currentState(tx: Pick<ExpoSQLiteDatabase, 'select'>, item: ReviewCard, now: number) {
  const row = tx
    .select({ previous: cardStates, exam: decks.examDate })
    .from(cardStates)
    .innerJoin(cards, eq(cards.id, cardStates.cardId))
    .innerJoin(decks, eq(decks.id, cards.deckId))
    .where(
      and(
        eq(cards.id, item.id),
        eq(cards.front, item.front),
        eq(cards.back, item.back),
        eq(cards.suspended, 0),
        eq(cardStates.reps, item.reps),
      ),
    )
    .get();
  if (!row) throw new StorageError('REVIEW_STALE');
  if (row.previous.due > now && !earlyEligible(row.previous, new Date(now), row.exam))
    throw new StorageError('REVIEW_STALE');
  return row;
}

export function createReviewRepository(getDatabase: () => ExpoSQLiteDatabase, nextId: () => string) {
  return {
    plans: (now: number) => run(() => readPlans(getDatabase(), new Date(now))),
    queue: (now: number) => run(() => loadQueue(getDatabase(), now)),
    grade: (item: ReviewCard, rating: Grade, now: number) =>
      run(() =>
        getDatabase().transaction(
          (tx) => {
            const { previous, exam } = currentState(tx, item, now);
            return saveGrade(tx, previous, rating, now, nextId(), exam);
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
  exam: number | null,
) {
  const next = scheduleReview(previous, rating, new Date(now), {
    examDate: exam ? new Date(exam) : undefined,
  });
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
