import type { Reader } from '../features/ocr';
import type { generate } from '../features/generation/generate';
import type { scheduleReview } from '../features/srs';
import type { buildDailyPlan } from '../features/srs/planner';
export type OcrEngine = Reader;
export type CardGenerator = typeof generate;
export type Scheduler = { scheduleReview: typeof scheduleReview; buildDailyPlan: typeof buildDailyPlan };
export type { QuizGenerator } from '../features/quiz/generator';
export type { DeckRepository, CardRepository } from '../db/repositories';
