import { quizRepo, advanced } from '../../db';

import { makeQuiz } from './optional';
import type { StoredCard } from '../../db/repositories';
export const quizService = {
  start: (cards: StoredCard[], signal: AbortSignal) => makeQuiz(cards, signal),
  history: advanced.quizHistory,
  ...quizRepo,
};
