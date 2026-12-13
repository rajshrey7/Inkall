import { and, eq } from 'drizzle-orm';
import type { ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite';
import { type Question, score } from '../../features/quiz/generator';
import { decks, quizzes, questions, attempts, cardStates, cards } from '../schema';
import { saveGrade } from './review';
import { run, StorageError } from './result';

type Tx = Pick<ExpoSQLiteDatabase, 'select' | 'insert' | 'update'>;

function submit(tx: Tx, deckId: string, items: Question[], answers: string[], id: () => string) {
  if (!items.length || answers.length !== items.length) throw new StorageError('INVALID_CARDS');
  const quizId = id(),
    attemptId = id(),
    now = Date.now();
  const result = score(items, answers);
  tx.insert(quizzes).values({ id: quizId, deckId, createdAt: now }).run();
  for (const { options, ...q } of items) {
    tx.insert(questions)
      .values({ ...q, id: id(), quizId, optionsJson: JSON.stringify(options) })
      .run();
  }
  tx.insert(attempts)
    .values({
      id: attemptId,
      quizId,
      takenAt: now,
      score: result.ratio,
      answersJson: JSON.stringify({ answers, missed: result.missed }),
    })
    .run();
  return { ...result, attemptId };
}

function apply(tx: Tx, attemptId: string, id: () => string) {
  const attempt = tx.select().from(attempts).where(eq(attempts.id, attemptId)).get();
  if (!attempt || attempt.applied) throw new StorageError('REVIEW_STALE');
  const { missed } = JSON.parse(attempt.answersJson) as { missed: string[] };
  const now = Date.now();
  for (const cardId of new Set(missed)) {
    const row = tx
      .select({ state: cardStates, exam: decks.examDate })
      .from(cardStates)
      .innerJoin(cards, eq(cards.id, cardStates.cardId))
      .innerJoin(decks, eq(cards.deckId, decks.id))
      .where(and(eq(cardStates.cardId, cardId), eq(cards.suspended, 0)))
      .get();
    if (!row || (row.state.lastReview ?? 0) > attempt.takenAt) throw new StorageError('REVIEW_STALE');
    saveGrade(tx, row.state, 1, now, id(), row.exam);
  }
  tx.update(attempts).set({ applied: 1 }).where(eq(attempts.id, attemptId)).run();
}
export function createQuizRepo(db: () => ExpoSQLiteDatabase, id: () => string) {
  return {
    finish: (deckId: string, items: Question[], answers: string[]) =>
      run(() => db().transaction((tx) => submit(tx, deckId, items, answers, id))),
    retryMissed: (attemptId: string) =>
      run(() => db().transaction((tx) => apply(tx, attemptId, id), { behavior: 'immediate' })),
  };
}
