import { createEmptyCard, fsrs, Rating, type Card, type Grade } from 'ts-fsrs';
import type { cardStates } from '../../db/schema';

export type CardState = typeof cardStates.$inferSelect;
export type { Grade };
export const grades = [
  { label: 'Again', rating: Rating.Again },
  { label: 'Hard', rating: Rating.Hard },
  { label: 'Good', rating: Rating.Good },
  { label: 'Easy', rating: Rating.Easy },
] as const;

const intensive = fsrs({ enable_fuzz: false, request_retention: 0.95 });
const scheduler = fsrs({ enable_fuzz: false });

function serialize(cardId: string, card: Card, elapsedDays: number): CardState {
  return {
    cardId,
    due: card.due.getTime(),
    stability: card.stability,
    difficulty: card.difficulty,
    scheduledDays: card.scheduled_days,
    learningSteps: card.learning_steps,
    elapsedDays,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state,
    lastReview: card.last_review?.getTime() ?? null,
  };
}

export function createInitialState(cardId: string, now: Date): CardState {
  return serialize(cardId, createEmptyCard(now), 0);
}

export function scheduleReview(
  previous: CardState,
  grade: Grade,
  now: Date,
  opts: { examDate?: Date } = {},
): CardState {
  const exam = opts.examDate;
  const engine = exam && exam > now && +exam - +now <= 14 * 86400000 ? intensive : scheduler;
  const last = previous.lastReview;
  const { card } = engine.next(
    {
      due: new Date(previous.due),
      stability: previous.stability,
      difficulty: previous.difficulty,
      scheduled_days: previous.scheduledDays,
      learning_steps: previous.learningSteps,
      reps: previous.reps,
      lapses: previous.lapses,
      state: previous.state,
      last_review: last === null ? undefined : new Date(last),
    },
    now,
    grade,
  );
  const elapsed = last === null ? 0 : Math.floor((now.getTime() - last) / 86400000);
  const result = serialize(previous.cardId, card, elapsed);
  if (exam && exam > now) {
    const cutoff = new Date(exam);
    cutoff.setDate(cutoff.getDate() - 1);
    // Once the cutoff has passed, never schedule into the past.
    if (cutoff > now && result.due > +cutoff) {
      result.due = +cutoff;
      result.scheduledDays = Math.floor((+cutoff - +now) / 86400000);
    }
  }
  return result;
}
