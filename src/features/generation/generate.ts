import { parseAI } from './evidence';
import type { Result } from '../../core';
import type { LocalModel } from '../models';
import type { DraftCard } from './index';
import { fromNotes } from './rules';

export type Batch = { cards: DraftCard[]; message: string };
export { parseAI };
export async function generate(
  notes: string,
  ai: LocalModel | null,
  signal: AbortSignal,
): Promise<Result<Batch>> {
  if (ai && notes.length > 1800) return { ok: false, error: { code: 'AI_LIMIT' } };
  if (ai && !signal.aborted) {
    try {
      const cards = parseAI(await ai.complete(notes, signal), notes);
      if (cards.length && !signal.aborted)
        return {
          ok: true,
          value: {
            cards,
            message: 'AI draft. Check each question and answer against your notes.',
          },
        };
    } catch {
      /* An unsupported device, corrupt model or invalid output uses the offline rules. */
    }
  }
  if (signal.aborted) return { ok: false, error: { code: 'CANCELLED' } };
  const cards = fromNotes(notes);
  if (!cards.length) return { ok: false, error: { code: 'INVALID_CARDS' } };
  if (cards.length > 40) return { ok: false, error: { code: 'CARD_LIMIT' } };
  const message = ai
    ? 'AI could not produce a usable draft. Showing rule-based cards instead.'
    : 'Only clear facts were turned into cards. Some lines may be skipped.';
  return { ok: true, value: { cards, message } };
}
