import { quizRepo, advanced } from '../../db';
import { installed } from '../models/download';
import { makeQuiz, suggest } from './optional';
import type { StoredCard } from '../../db/repositories';
export const quizService = {
  start: (cards: StoredCard[], signal: AbortSignal) =>
    makeQuiz(cards, signal, installed() ? suggest : undefined),
  history: advanced.quizHistory,
  ...quizRepo,
};
