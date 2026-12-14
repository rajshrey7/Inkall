import type { DraftCard } from './index';
import { canonical, contains, distinct, facts, fragment, usable } from './facts';
import { prompts } from './rules';
import { exactBlank } from './wording';

const skip = new Set(
  'a an the and by at have has had do does did is are was were which what where how many much fast long when who why can would could will should might must to as on of from during with for in into through it they this that text passage notes document according following given related term name called example type kind process role function purpose order'.split(
    ' ',
  ),
);
function content(sentence: string) {
  return (canonical(sentence).match(/[\p{L}\p{N}]+/gu) ?? [])
    .filter((w) => !skip.has(w))
    .map((w) => (w.length > 4 ? w.replace(/(?:ies|ing|ed|s)$/, '') : w));
}

function supported(front: string, back: string, line: string) {
  if (!contains(line, back) || fragment(line)) return false;
  const topic = content(front);
  const words = new Set(content(line));
  const negative = /\b(?:cannot|not|never|no|except|without|unless)\b/i;
  return (
    !!topic.length &&
    topic.every((w) => words.has(w)) &&
    negative.test(front + ' ' + back) === negative.test(line)
  );
}

// The model nominates a fact. Its free-form wording never reaches a saved card.
function render(line: string, answer: string) {
  const possible = prompts(line);
  const aligned = possible.filter((c) => contains(c.back, answer) || contains(answer, c.back));
  if (aligned.length === 1) return aligned[0];
  if (possible.length || !content(answer).length || answer.split(/\s+/).length > 10) return;
  // Use the exact words from the page even if the model changed capitalization.
  const start = line.toLowerCase().indexOf(canonical(answer));
  if (start < 0 || /^(?:it|they|this|that|these|those|he|she)\b/i.test(line)) return;
  const selected = line.slice(start, start + canonical(answer).length);
  if (/^(?:a|an|the|and|or|not|never|without|except|no)$/i.test(selected)) return;
  return exactBlank(line, selected);
}

export function parseAI(raw: string, notes: string): DraftCard[] {
  const list = JSON.parse(raw)?.cards;
  if (!Array.isArray(list)) return [];
  const sentences = facts(notes);
  const drafts: DraftCard[] = [];
  const conflicts = new Map<string, Set<string>>();
  for (const line of sentences) {
    for (const card of prompts(line)) {
      const key = canonical(card.front);
      const answers = conflicts.get(key) ?? new Set<string>();
      answers.add(canonical(card.back));
      conflicts.set(key, answers);
    }
  }
  for (const item of list.slice(0, 25)) {
    if (typeof item?.question !== 'string' || typeof item.answer !== 'string') continue;
    const front = item.question.trim(),
      back = item.answer.trim();
    if (
      !/^(?:who|what|when|where|why|which|how|in what|by what|for what|at what)\s[^?]{5,220}\?$/i.test(
        front,
      )
    )
      continue;
    if (
      /\b(?:this|that|they|it|above|given text|according to|passage|notes)\b/i.test(front) ||
      !usable({ front, back })
    )
      continue;
    const matches = sentences.filter((s) => supported(front, back, s));
    if (matches.length !== 1) continue;
    const card = render(matches[0], back);
    if (card && (conflicts.get(canonical(card.front))?.size ?? 0) <= 1)
      drafts.push({ ...card, source: 'llm' });
  }
  return distinct(drafts).slice(0, 5);
}

export function evidence(card: DraftCard, sentences: string[]) {
  const matches = sentences.filter((s) => contains(s, card.back));
  if (matches.length === 1) return matches[0];
  const direct = matches.filter((line) =>
    prompts(line).some(
      (c) => canonical(c.front) === canonical(card.front) && canonical(c.back) === canonical(card.back),
    ),
  );
  if (direct.length === 1) return direct[0];
  const terms = content(card.front);
  const candidates = matches.filter((m) => terms.length && terms.every((t) => content(m).includes(t)));
  return candidates.length === 1 ? candidates[0] : undefined;
}
