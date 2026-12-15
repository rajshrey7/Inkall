import type { Line } from './service';

// Keep vocabulary within the reviewed page. Never rewrite a token containing a digit.
export function distance(a: string, b: string) {
  const costs = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diagonal = costs[0];
    costs[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const previous = costs[j];
      costs[j] = Math.min(costs[j - 1] + 1, previous + 1, diagonal + Number(a[i - 1] !== b[j - 1]));
      diagonal = previous;
    }
  }
  return costs[b.length];
}
const words = (value: string) => value.match(/\b[A-Za-z]{5,24}\b/g) ?? [];
function closest(word: string, known: Map<string, string>) {
  const key = word.toLowerCase();
  if (known.has(key)) return;
  let limit = key.length >= 9 ? 2 : 1;
  let result: string | undefined;
  for (const [candidate, spelling] of known) {
    if (Math.abs(candidate.length - key.length) > limit) continue;
    const cost = distance(candidate, key);
    if (cost > limit) continue;
    if (result !== undefined && cost === limit) return;
    result = spelling;
    limit = cost;
  }
  return result;
}
export function suggestions(text: string, rows: Line[]) {
  const known = new Map<string, string>();
  for (const row of rows) {
    if (row.checked) for (const word of words(row.text)) known.set(word.toLowerCase(), word);
  }
  const result = [];
  for (const word of new Set(words(text))) {
    const replacement = closest(word, known);
    if (replacement)
      result.push({ word, replacement, text: text.replace(new RegExp('\\b' + word + '\\b'), replacement) });
    if (result.length === 3) break;
  }
  return result;
}
