import type { DraftCard } from './index';

export const normalize = (s: string) => s.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
export const canonical = (s: string) => normalize(s).replace(/[.?!]+$/, '');
const bullet = /^(?:[-*•▪]|(?:\d+)[.)])\s+/;
const continuation =
  /\b(?:the|an?|and|or|to|by|of|for|in|from|is|are|as|because|that|with|into|which|through|called|uses?|stores?|converts?|absorbs?)$/i;
const label =
  /^(?:notes?|summary|topics?|syllabus|chapter|unit|page|diagram|fig(?:ure)?|table|example|date|heading|introduction|important|key points?|exercises?|questions?|answer|ans|q|a|definition|advantages|disadvantages|types?)\s*[\d.]*$/i;
export function badTopic(s: string) {
  return (
    !/\p{L}/u.test(s) ||
    label.test(s) ||
    /^(?:it|they|he|she|we|i|you|these|those|this|that|there|who|what|why|where|when|how|which|and|or|but)\b/i.test(
      s,
    ) ||
    s.split(' ').length > 11
  );
}
export function fragment(s: string) {
  return (
    !/[\p{L}\p{N}]/u.test(s) ||
    s.length > 500 ||
    /https?:\/\/|�|[|~_^]{2,}|\.{3,}|[!?]{2,}/i.test(s) ||
    /^(?:page|chapter|unit|fig(?:ure)?|table|lecture)\s*[\d.]+\b/i.test(s) ||
    /(?:\b[a-z]\s+){4}/i.test(s)
  );
}
function lines(notes: string) {
  const out: string[] = [];
  for (const raw of notes.replace(/\u00ad/g, '').split(/\r?\n/)) {
    const text = raw.trim().replace(/\s+/g, ' ');
    const prev = out.at(-1) ?? '';
    const next = text.replace(bullet, '');
    const connected =
      prev &&
      next &&
      !bullet.test(text) &&
      !/[.!?;:]$/.test(prev) &&
      !/^.{1,55}:\s/.test(next) &&
      prev.length + next.length < 500;
    if (connected && /-$/.test(prev) && /^[a-z]/.test(next)) out[out.length - 1] = prev.slice(0, -1) + next;
    else if (
      connected &&
      (continuation.test(prev) ||
        /^(?:and|which|because|of|into|to|by|from|for|that|with|in|through)\s/i.test(next))
    )
      out[out.length - 1] = prev + ' ' + next;
    else out.push(next);
  }
  return out;
}
export function facts(notes: string) {
  return lines(notes)
    .flatMap((line) => line.replace(/([.!])\s+(?=[\p{Lu}\d])/gu, '$1\n').split(/\n|;\s+/))
    .map((line) => line.trim())
    .filter(Boolean);
}
export function usable({ front, back }: DraftCard) {
  const answer = canonical(back);
  return (
    !!answer &&
    front.length <= 240 &&
    back.length <= 320 &&
    !fragment(back) &&
    !continuation.test(answer) &&
    !/^(\d{1,2}:\d{2}|it|this|that|they|yes|no|true|false|none|etc|unknown|something|anything|n\/a)$/i.test(
      answer,
    ) &&
    !/(?:[,:;]|[?])$/.test(back) &&
    !canonical(front).includes('�') &&
    !contains(front, back)
  );
}
export function contains(text: string, phrase: string) {
  const a = normalize(text),
    b = canonical(phrase);
  if (!b) return false;
  let pos = a.indexOf(b);
  while (pos >= 0) {
    if (!/[\p{L}\p{N}]/u.test((a[pos - 1] ?? '') + (a[pos + b.length] ?? ''))) return true;
    pos = a.indexOf(b, pos + 1);
  }
  return false;
}
export function distinct(drafts: DraftCard[]) {
  const index = new Map<string, DraftCard | null>();
  for (const card of drafts) {
    if (!usable(card)) continue;
    const key = canonical(card.front);
    const old = index.get(key);
    if (old === undefined) index.set(key, card);
    else if (old && canonical(old.back) !== canonical(card.back)) index.set(key, null);
  }
  return [...index.values()].filter((c): c is DraftCard => c !== null);
}
