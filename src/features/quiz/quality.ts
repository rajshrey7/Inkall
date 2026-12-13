import { canonical, contains } from '../generation/facts';
import type { StoredCard } from '../../db/repositories';
type Card = Pick<StoredCard, 'front' | 'back' | 'id'>;
const stop = new Set(
  'a an and or on of to is are was were did do does it this the for with by from can should what why where which when how in that about into than as have has used use at not their its our they be you your one all only also such between'.split(
    ' ',
  ),
);
function words(s: string): string[] {
  return canonical(s).match(/[\p{L}\p{N}]+(?:[-'][\p{L}\p{N}]+)*/gu) ?? [];
}
function shape(s: string) {
  const value = canonical(s);
  if (/^\d{4}$/.test(value)) return 'year';
  if (/^[+-]?\d+(?:\.\d+)?\s*([a-z%°]+)?$/.test(value)) return 'number' + value.replace(/^[+-\d.\s]+/, '');
  if (/^(?:yes|no|true|false)$/.test(value)) return 'boolean';
  if (/^[A-Z]{2,8}$/.test(s.trim())) return 'acronym';
  return 'text';
}
function related(card: Card, candidate: Card) {
  const a = words(card.front),
    b = words(candidate.front);
  const common = a.filter((w) => !stop.has(w) && b.includes(w));
  const aWords = words(card.back),
    bWords = words(candidate.back);
  const overlap = aWords.filter((w) => !stop.has(w) && bWords.includes(w));
  const sameLead = a.length >= 3 && a[0] === b[0] && a[1] === b[1];
  if (!common.length && !overlap.length && !(sameLead && shape(card.back) !== 'text')) return 0;
  return (
    common.length * 5 +
    overlap.length * 3 +
    Number(sameLead) +
    1 / (1 + Math.abs(aWords.length - bWords.length))
  );
}
function plausible(card: Card, answer: string) {
  const a = words(card.back).length,
    b = words(answer).length;
  return (
    shape(card.back) === shape(answer) &&
    b > 0 &&
    b <= 20 &&
    Math.max(a, b) <= Math.min(a, b) * 2 + 1 &&
    !contains(card.front, answer) &&
    !contains(card.back, answer) &&
    !contains(answer, card.back)
  );
}
export function alternatives(card: Card, candidates: Card[], extras: string[]) {
  const ranked: { answer: string; rank: number }[] = [];
  for (const c of candidates.slice(0, 300)) {
    if (c.id === card.id || !plausible(card, c.back)) continue;
    const rank = related(card, c);
    if (rank) ranked.push({ answer: c.back, rank });
  }
  const choices = new Map<string, string>();
  for (const { answer } of ranked.sort((a, b) => b.rank - a.rank)) {
    choices.set(canonical(answer), answer);
    if (choices.size === 3) break;
  }
  for (const answer of extras) {
    if (choices.size === 3) break;
    if (plausible(card, answer)) choices.set(canonical(answer), answer);
  }
  return [...choices.values()];
}
export function clearCards(cards: Card[]) {
  const unique = new Map<string, Card | null>();
  for (const card of cards) {
    const question = canonical(card.front);
    if (
      card.back.length > 500 ||
      card.front.length > 500 ||
      !question ||
      !canonical(card.back) ||
      contains(card.front, card.back)
    )
      continue;
    const old = unique.get(question);
    if (old === undefined) unique.set(question, card);
    else if (old && canonical(old.back) !== canonical(card.back)) unique.set(question, null);
  }
  return [...unique.values()].filter((c): c is Card => !!c);
}
export function fill(card: Card) {
  const direct = { prompt: card.front + (/_{2,}/.test(card.front) ? '' : '\n____'), answer: card.back };
  if (/_{2,}/.test(card.front)) return direct;
  // Leave the condition visible and ask for the entire measurement, including the unit.
  const quantity =
    /^([+-]?\d[\d,.]*(?: × 10\^?-?\d+)?\s*(?:°[CF]|[a-zA-ZµΩ]+(?:\/[a-zA-Z]+)?[²³]?|%)) ((?:at|in|near|under|for|when) .+)$/i.exec(
      card.back,
    );
  if (quantity && !contains(card.front, quantity[1]))
    return { prompt: card.front + '\n____ ' + quantity[2], answer: quantity[1] };
  if (words(card.back).length <= 5 || /^[+-]?\d/.test(card.back)) return direct;
  const terms = Array.from(card.back.matchAll(/[\p{L}\p{N}]+(?:[-'][\p{L}\p{N}]+)*/gu));
  const eligible = terms.filter(
    ([w]) =>
      !stop.has(canonical(w)) &&
      !contains(card.front, w) &&
      terms.filter(([other]) => canonical(other) === canonical(w)).length === 1,
  );
  const term =
    eligible.find(([w]) => /^[A-Z]{2,}$/.test(w)) ??
    eligible.filter(([w]) => w.length >= 4).sort((a, b) => b[0].length - a[0].length)[0];
  if (!term) return direct;
  const masked = card.back.slice(0, term.index) + '____' + card.back.slice(term.index + term[0].length);
  return { prompt: card.front + '\n' + masked, answer: term[0] };
}
