import type { DraftCard } from './index';
import { canonical, contains, distinct, facts, fragment, usable } from './facts';

const skip = new Set(
  'a an the and by at do does did is are was were which what where how when who why can would could will should might must to as on of from during with for in into through it they this that text passage notes document according following given related term name called example type kind process role function purpose order'.split(
    ' ',
  ),
);
function content(sentence: string) {
  return (canonical(sentence).match(/[\p{L}\p{N}]+/gu) ?? [])
    .filter((w) => !skip.has(w))
    .map((w) => (w.length > 4 ? w.replace(/(?:ies|ing|ed|s)$/, '').slice(0, 5) : w));
}
function supported(front: string, back: string, sentences: string[]) {
  const topic = content(front);
  if (!topic.length || !usable({ front, back })) return false;
  return sentences.some((line) => {
    if (!contains(line, back) || fragment(line)) return false;
    const words = new Set(content(line));
    return (
      topic.every((w) => words.has(w)) &&
      /\b(?:not|never|no|except|without)\b/i.test(front + ' ' + back) ===
        /\b(?:not|never|no|except|without)\b/i.test(line)
    );
  });
}

export function parseAI(raw: string, notes: string): DraftCard[] {
  const list = JSON.parse(raw)?.cards;
  if (!Array.isArray(list)) return [];
  const sentences = facts(notes);
  const drafts: DraftCard[] = [];
  for (const item of list.slice(0, 25)) {
    if (typeof item?.question !== 'string' || typeof item.answer !== 'string') continue;
    const front = item.question.trim(),
      back = item.answer.trim();
    if (!/^(?:who|what|when|where|why|which|how|in what|by what|for what)\s[^?]{5,220}\?$/i.test(front))
      continue;
    if (/\b(?:this|that|they|it|above|given text|according to|passage|notes)\b/i.test(front)) continue;
    if (supported(front, back, sentences)) drafts.push({ front, back, source: 'llm' });
  }
  return distinct(drafts).slice(0, 5);
}
export function evidence(card: DraftCard, sentences: string[]) {
  const matches = sentences.filter((s) => contains(s, card.back));
  if (matches.length === 1) return matches[0];
  const terms = content(card.front);
  return matches.find((m) => terms.length && terms.every((t) => content(m).includes(t)));
}
