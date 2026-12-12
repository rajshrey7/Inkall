import { reviewRepo } from '../../db';
import type { ReviewCard } from '../../db/repositories/review';
import type { Grade } from '../srs';

export const reviewService = {
  queue: () => reviewRepo.queue(Date.now()),
  grade: (card: ReviewCard, rating: Grade) =>
    reviewRepo.grade(card, rating, Date.now()),
};
