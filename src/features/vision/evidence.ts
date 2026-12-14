import { distance } from './spelling';

// Match whole words monotonically. A skipped word must not shift every later match.
function align(tokens: string[], scan: string[]) {
  const costs = [Array.from({ length: scan.length + 1 }, (_, i) => i)];
  const steps: number[][] = [[]];
  for (let i = 1; i <= tokens.length; i++) {
    const row = [i],
      moves = [1],
      prev = costs[i - 1];
    for (let j = 1; j <= scan.length; j++) {
      const a = tokens[i - 1],
        b = scan[j - 1];
      const delta = a === b ? 0 : distance(a, b) / Math.max(a.length, b.length);
      const choices = [prev[j - 1] + delta * 1.6, prev[j] + 1, row[j - 1] + 1];
      const best = Math.min(...choices);
      row.push(best);
      moves.push(choices.indexOf(best));
    }
    costs.push(row);
    steps.push(moves);
  }
  const matches = new Map<number, string>();
  let i = tokens.length,
    j = scan.length;
  while (i && j) {
    const step = steps[i][j];
    if (!step) matches.set(i - 1, scan[j - 1]);
    if (step !== 2) i--;
    if (step !== 1) j--;
  }
  return matches;
}

const tokens = (s: string): string[] => s.toLowerCase().match(/\b[a-z]{2,22}\b/g) ?? [];
const locked =
  /^(no|not|nor|never|without|except|cannot|neither|unless|normal|positive|negative|increase|decrease|always|every)$/;
type Known = (word: string) => boolean;
function bestMatch(key: string, options: string[], known: Known) {
  if (key.length < 4 || known(key) || locked.test(key)) return key;
  const votes = new Map<string, number>();
  for (const candidate of options) {
    if (candidate.length < 4 || !known(candidate) || locked.test(candidate)) continue;
    const edits = distance(key, candidate);
    if (edits * 3 > Math.max(key.length, candidate.length)) continue;
    votes.set(candidate, (votes.get(candidate) ?? 0) + 1);
  }
  if (votes.size !== 1) return key;
  const [candidate, hits] = Array.from(votes)[0];
  if (distance(key, candidate) > 1 && hits < 2 && key.length < 6) return key;
  return candidate;
}
// A second scan may be one stroke away from a clear dictionary match.
// Do not recursively feed reconstructions back into the page vocabulary.
function corroborate(key: string, choices: string[], known: Known, resolve: (word: string) => string) {
  if (key.length < 6 || known(key) || locked.test(key)) return key;
  const matches = new Map<string, number>();
  const supported = new Set<string>();
  for (const word of choices) {
    if (word.length < 6 || word === key || known(word) || locked.test(word)) continue;
    const candidate = resolve(word);
    if (
      candidate === word ||
      !known(candidate) ||
      locked.test(candidate) ||
      distance(word, candidate) !== 1
    )
      continue;
    const edits = distance(key, candidate);
    if (key.length - candidate.length > 1 || edits > Math.ceil(candidate.length / 3)) continue;
    if (key.endsWith('s') && !candidate.endsWith('s')) continue;
    if (edits * 3 <= candidate.length && [...candidate].every((c) => key.includes(c) || word.includes(c)))
      supported.add(candidate);
    matches.set(candidate, (matches.get(candidate) ?? 0) + 1);
  }
  if (matches.size !== 1) return key;
  const [choice, votes] = Array.from(matches)[0];
  if (choices.some((w) => known(w) && w !== choice)) return key;
  if (votes >= 2) return choice;
  return !choices.includes(key) && choice.length >= 8 && supported.has(choice) ? choice : key;
}
export function alignWords(
  raw: string,
  others: string[],
  known: Known,
  resolve: (word: string) => string = (w) => w,
) {
  const keys = tokens(raw);
  if (!keys.length || keys.length > 90) return raw;
  const otherTokens = others.map(tokens).filter((t) => t.length > 0 && t.length <= 90);
  const references = otherTokens.map((t) => align(keys, t));
  let index = -1;
  return raw.replace(/\b[a-z]{2,22}\b/gi, (word) => {
    index++;
    if (!/^[A-Z]?[a-z]+$/.test(word)) return word;
    const choices = references.map((m) => m.get(index) ?? '');
    const key = word.toLowerCase();
    const direct = bestMatch(key, choices, known);
    const match = direct === key ? corroborate(key, choices, known, resolve) : direct;
    return word === key ? match : match[0].toUpperCase() + match.slice(1);
  });
}

// Only rejoin alphabetic fragments when another view actually contains the joined word.
export function joinFragments(text: string, others: string[], known: Known) {
  const evidence = new Set(others.flatMap(tokens));
  const gaps = /\b([a-zA-Z]{2,12})[ \t]+(?=([a-z]{2,12})\b)/g;
  let end = 0;
  return text.replace(gaps, (prefix, a: string, b: string, index: number) => {
    const first = a.toLowerCase(),
      joined = first + b;
    if (index < end || locked.test(first) || locked.test(b) || locked.test(joined)) return prefix;
    if (!evidence.has(joined) || (known(first) && known(b))) return prefix;
    end = index + prefix.length + b.length;
    return a;
  });
}
