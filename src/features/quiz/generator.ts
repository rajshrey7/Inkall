import type { Result } from '../../core';
import type { StoredCard } from '../../db/repositories';

export interface Question {
  cardId: string;
  kind: 'mcq' | 'tf' | 'fill';
  prompt: string;
  options: string[];
  answer: string;
  explanation: string;
}
type Card = Pick<StoredCard, 'id' | 'front' | 'back'>;
type Rng = () => number;
export type QuizGenerator = (cards: Card[], random?: Rng, extras?: string[]) => Result<Question[]>;

const key = (text: string) => text.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
function shuffle<T>(items: T[], random: Rng) {
  const values = items.slice();
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
  return values;
}

function alternatives(card: Card, cards: Card[], random: Rng, extras: string[]) {
  const excluded = new Set(cards.filter((c) => key(c.front) === key(card.front)).map((c) => key(c.back)));
  const choices: string[] = [];
  for (const answer of [...shuffle(cards, random).map((c) => c.back), ...extras]) {
    const normalized = key(answer);
    if (!normalized || excluded.has(normalized)) continue;
    choices.push(answer);
    excluded.add(normalized);
    if (choices.length === 3) break;
  }
  return choices;
}

function fill(card: Card, random: Rng) {
  const words = Array.from(card.back.matchAll(/[\p{L}\p{M}\p{N}]+/gu));
  const targets = words.filter((m) => m[0].length >= 3);
  if (words.length < 2 || !targets.length) return { prompt: card.front + '\n____', answer: card.back };
  const word = targets[Math.floor(random() * targets.length)];
  const masked = card.back.slice(0, word.index) + '____' + card.back.slice(word.index + word[0].length);
  return { prompt: card.front + '\n' + masked, answer: word[0] };
}
function question(card: Card, kind: Question['kind'], other: string[], random: Rng): Question {
  const base = { cardId: card.id, explanation: card.front + '\n' + card.back };
  if (kind === 'mcq' && other.length)
    return {
      ...base,
      kind,
      prompt: card.front,
      answer: card.back,
      options: shuffle([card.back, ...other], random),
    };
  if (kind === 'tf' && other.length) {
    const correct = random() < 0.5;
    return {
      ...base,
      kind,
      prompt: card.front + '\n\n' + (correct ? card.back : other[0]),
      answer: correct ? 'True' : 'False',
      options: ['True', 'False'],
    };
  }
  return { ...base, kind: 'fill', ...fill(card, random), options: [] };
}

export const generateQuiz: QuizGenerator = (cards, random = Math.random, extras = []) => {
  const deck = shuffle(
    cards.filter((c) => c.front.trim() && c.back.trim()),
    random,
  );
  if (!deck.length) return { ok: false, error: { code: 'INVALID_CARDS' } };
  const kinds = ['mcq', 'tf', 'fill'] as const;
  const size = deck.length >= 8 ? 10 : deck.length;
  const value = Array.from({ length: size }, (_, i) => {
    const card = deck[i % deck.length];
    const kind = kinds[((i % deck.length) + Math.floor(i / deck.length)) % 3];
    return question(card, kind, alternatives(card, deck, random, extras), random);
  });
  return { ok: true, value };
};
export function score(questions: Question[], answers: string[]) {
  const correct = questions.map((q, i) => key(q.answer) === key(answers[i] ?? ''));
  const missed = [...new Set(questions.filter((_, i) => !correct[i]).map((q) => q.cardId))];
  const count = correct.filter(Boolean).length;
  return { correct, missed, count, ratio: count / Math.max(questions.length, 1) };
}
