import { z } from 'zod';
import type { Result } from '../../core';

export const maxBytes = 8 * 1024 * 1024;
const epoch = z.int().min(0).max(8640000000000000);
const count = z.int().min(0).max(10000000);
const flag = z.union([z.literal(0), z.literal(1)]);
const state = z
  .strictObject({
    due: epoch,
    stability: z.number().min(0).max(1000000),
    difficulty: z.number().min(0).max(10),
    learningSteps: count,
    elapsedDays: count,
    scheduledDays: count,
    reps: count,
    lapses: count,
    state: z.union([flag, z.literal(2), z.literal(3)]),
    lastReview: epoch.nullable(),
  })
  .refine(
    (s) =>
      s.lapses <= s.reps &&
      (s.reps === 0 ? s.state === 0 && s.lastReview === null : s.lastReview !== null && s.stability > 0),
  );
const side = z
  .string()
  .max(100000)
  .refine((s) => !!s.trim() && !s.includes('\0'));
const card = z.strictObject({
  front: side,
  back: side,
  source: z.enum(['rule', 'manual', 'llm']),
  type: z.enum(['basic', 'cloze']),
  suspended: flag,
  createdAt: epoch,
  schedule: state,
});
export const format = z
  .strictObject({
    format: z.literal('inkall.deck'),
    version: z.literal(1),
    name: side,
    examDate: epoch.nullable(),
    cards: z.array(card).max(10000),
  })
  .refine(
    (data) =>
      new Set(data.cards.map((c) => JSON.stringify([c.type, c.front, c.back]))).size === data.cards.length,
  );
export type Backup = z.infer<typeof format>;
export function parseBackup(text: string): Result<Backup> {
  try {
    if (text.length > maxBytes || new TextEncoder().encode(text).length > maxBytes) throw Error();
    const parsed = format.safeParse(JSON.parse(text));
    if (parsed.success) return { ok: true, value: parsed.data };
  } catch {
    /* Never echo source contents. */
  }
  return { ok: false, error: { code: 'INVALID_BACKUP' } };
}
