import { advanced, reviewRepo } from '../../db';
import type { ReviewCard } from '../../db/repositories/review';
import type { Grade } from '../srs';

export const reviewService = {
  plans: () => reviewRepo.plans(Date.now()),
  setLimit: (limit: number) =>
    advanced.writeSetting('examLimit', String(Math.min(999, Math.max(10, Math.round(limit))))),
  queue: () => reviewRepo.queue(Date.now()),
  grade: (card: ReviewCard, rating: Grade) => reviewRepo.grade(card, rating, Date.now()),
};
