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
): CardState {
  const last = previous.lastReview;
  const { card } = scheduler.next(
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
  const elapsed =
    last === null ? 0 : Math.floor((now.getTime() - last) / 86400000);
  return serialize(previous.cardId, card, elapsed);
}
