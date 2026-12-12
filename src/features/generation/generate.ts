import type { Result } from '../../core';
import type { LocalModel } from '../models';
import type { DraftCard } from './index';
import { fromNotes } from './rules';

export type Batch = { cards: DraftCard[]; message: string };
const normalize = (text: string) =>
  text.toLowerCase().replace(/\s+/g, ' ').trim();

export function parseAI(raw: string, notes: string): DraftCard[] {
  const list = JSON.parse(raw)?.cards;
  if (!Array.isArray(list)) return [];
  const source = normalize(notes);
  const seen = new Set<string>();
  const cards: DraftCard[] = [];
  for (const item of list) {
    if (typeof item?.question !== 'string' || typeof item?.answer !== 'string')
      continue;
    const front = item.question.trim(),
      back = item.answer.trim();
    if (front.length < 4 || front.length > 260 || !back || back.length > 700)
      continue;
    if (!source.includes(normalize(back)) || seen.has(normalize(front)))
      continue;
    cards.push({ front, back, source: 'llm' });
    seen.add(normalize(front));
    if (cards.length === 5) break;
  }
  return cards;
}
export async function generate(
  notes: string,
  ai: LocalModel | null,
  signal: AbortSignal,
): Promise<Result<Batch>> {
  if (ai && notes.length > 1800)
    return { ok: false, error: { code: 'AI_LIMIT' } };
  if (ai && !signal.aborted) {
    try {
      const cards = parseAI(await ai.complete(notes, signal), notes);
      if (cards.length && !signal.aborted)
        return {
          ok: true,
          value: {
            cards,
            message:
              'AI draft. Check each question and answer against your notes.',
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
    : 'Generated from your notes using rules.';
  return { ok: true, value: { cards, message } };
}
