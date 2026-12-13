import { clearCards, alternatives, fill } from './quality';
import { canonical as key } from '../generation/facts';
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

function shuffle<T>(items: T[], random: Rng) {
  const values = items.slice();
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
  return values;
}

function question(card: Card, kind: Question['kind'], other: string[], random: Rng): Question {
  const base = { cardId: card.id, explanation: card.front + '\n' + card.back };
  if (kind === 'mcq' && other.length >= 2)
    return {
      ...base,
      kind,
      prompt: card.front,
      answer: card.back,
      options: shuffle([card.back, ...other], random),
    };
  if (kind !== 'fill' && other.length) {
    const correct = random() < 0.5;
    return {
      ...base,
      kind: 'tf',
      prompt: card.front + '\n\n' + (correct ? card.back : other[0]),
      answer: correct ? 'True' : 'False',
      options: ['True', 'False'],
    };
  }
  return { ...base, kind: 'fill', ...fill(card), options: [] };
}

export const generateQuiz: QuizGenerator = (cards, random = Math.random, extras = []) => {
  const valid = clearCards(cards);
  const deck = shuffle(valid, random);
  if (!deck.length) return { ok: false, error: { code: 'INVALID_CARDS' } };
  const kinds = ['mcq', 'tf', 'fill'] as const;
  const size = deck.length >= 8 ? 10 : deck.length;
  const value: Question[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < deck.length * 2 && value.length < size; i++) {
    const card = deck[i % deck.length];
    const kind = kinds[((i % deck.length) + Math.floor(i / deck.length)) % 3];
    const choices = kind === 'fill' ? [] : alternatives(card, deck, card.id === cards[0]?.id ? extras : []);
    const q = question(card, kind, choices, random);
    const tag = card.id + '-' + q.kind;
    if (seen.has(tag)) continue;
    seen.add(tag);
    value.push(q);
  }
  return { ok: true, value };
};
export function score(questions: Question[], answers: string[]) {
  const correct = questions.map((q, i) => key(q.answer) === key(answers[i] ?? ''));
  const missed = [...new Set(questions.filter((_, i) => !correct[i]).map((q) => q.cardId))];
  const count = correct.filter(Boolean).length;
  return { correct, missed, count, ratio: count / Math.max(questions.length, 1) };
}
