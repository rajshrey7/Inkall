import { measurements } from './measurements';
import { alignWords, joinFragments } from './evidence';
import type { Line } from './service';
import { distance } from './spelling';

// Lazy loading keeps the lexicon out of the start-up path. Only index short prefixes.
function lexicon() {
  const tiers: string[][] = [
    require('wordlist-english/english-words-10.json'),
    require('wordlist-english/english-words-20.json'),
    require('wordlist-english/english-words-35.json'),
    require('wordlist-english/english-words-40.json'),
    require('wordlist-english/english-words-50.json'),
    require('wordlist-english/english-words-55.json'),
    require('wordlist-english/english-words-60.json'),
    require('wordlist-english/english-words-70.json'),
  ];
  const known = new Map<string, number>();
  const buckets = new Map<string, string[]>();
  for (const [level, list] of tiers.entries())
    for (const word of list) {
      if (!/^[a-z]{4,22}$/.test(word) || known.has(word)) continue;
      known.set(word, level);
      for (const key of [word.slice(0, 2), '-' + word.slice(-2)]) {
        if (!buckets.has(key)) buckets.set(key, []);
        buckets.get(key)!.push(word);
      }
    }
  return { known, buckets };
}
let dictionary: ReturnType<typeof lexicon> | undefined;
export function dictionaryWord(word: string) {
  return (dictionary ??= lexicon()).known.has(word.toLowerCase());
}
type Context = { dict: ReturnType<typeof lexicon>; observed: Map<string, number>; terms: Set<string> };
const words = (s: string): string[] => s.toLowerCase().match(/\b[a-z]{4,22}\b/g) ?? [];
const protectedWord =
  /^(never|without|except|cannot|neither|unless|normal|positive|negative|increase|decrease|always|every)$/;
function allowed(key: string, candidate: string, edits: number, ctx: Context) {
  if (protectedWord.test(candidate) || candidate + 's' === key) return false;
  if (ctx.terms.has(candidate) || ctx.observed.has(candidate)) return true;
  return edits === 1 && (ctx.dict.known.get(candidate) ?? 9) < 6;
}
function suggest(key: string, ctx: Context) {
  const { dict, observed, terms } = ctx;
  if (dict.known.has(key) || terms.has(key) || (key.endsWith('s') && dict.known.has(key.slice(0, -1))))
    return key;
  const limit = key.length >= 10 ? 3 : key.length >= 7 ? 2 : 1;
  const options = new Set([
    ...(dict.buckets.get(key.slice(0, 2)) ?? []),
    ...(dict.buckets.get('-' + key.slice(-2)) ?? []),
    ...terms,
  ]);
  let best = Infinity,
    next = Infinity,
    replacement = key;
  for (const candidate of options) {
    if (Math.abs(candidate.length - key.length) > limit) continue;
    const edits = distance(candidate, key);
    if (edits > limit || edits * 3 > candidate.length) continue;
    if (!allowed(key, candidate, edits, ctx)) continue;
    const evidence = terms.has(candidate) ? 1.5 : Math.min(1, (observed.get(candidate) ?? 0) * 0.5);
    const cost = edits + 0.08 * (dict.known.get(candidate) ?? 3) - evidence;
    if (cost < best) {
      next = best;
      best = cost;
      replacement = candidate;
    } else next = Math.min(next, cost);
  }
  if (
    replacement !== key &&
    observed.get(replacement) === 1 &&
    !terms.has(replacement) &&
    distance(key, replacement) > 1
  )
    return key;
  return next - best >= 0.25 ? replacement : key;
}

function propose(text: string, ctx: Context) {
  return text.replace(/\b[A-Za-z]{5,22}\b/g, (word) => {
    if (word === word.toUpperCase() || !/^([A-Z]?[a-z]+)$/.test(word)) return word;
    const key = word.toLowerCase();
    const candidate = suggest(key, ctx);
    return word === key ? candidate : candidate[0].toUpperCase() + candidate.slice(1);
  });
}

// Look for recurring field names, never propagate their values.
function repairLabel(line: string, labels: Map<string, number>) {
  return line.replace(/^([a-z]{3,14} [a-z]{3,14})(?=\s*:)/i, (label) => {
    const matches = Array.from(labels).filter(
      ([name, n]) => n >= 2 && distance(name, label.toLowerCase()) === 1,
    );
    if (matches.length !== 1 || (labels.get(label.toLowerCase()) ?? 0) >= 2) return label;
    const corrected = matches[0][0];
    return label[0] === label[0].toUpperCase()
      ? corrected[0].toUpperCase() + corrected.slice(1)
      : corrected;
  });
}
function pageEvidence(rows: Line[], sources: string[][], dict: Context['dict']) {
  const observed = new Map<string, number>();
  const labels = new Map<string, number>();
  for (const row of rows) {
    const label = row.text.toLowerCase().match(/^([a-z]{3,14} [a-z]{3,14})\s*:/)?.[1];
    if (label && words(label).length === 2 && words(label).every((w) => dict.known.has(w)))
      labels.set(label, (labels.get(label) ?? 0) + 1);
  }
  for (const variants of sources) {
    const readings = variants.slice(0, 3);
    for (const token of new Set(readings.flatMap(words))) {
      const n = readings.filter((r) => words(r).includes(token)).length;
      if (dict.known.has(token)) observed.set(token, (observed.get(token) ?? 0) + (n >= 2 ? 2 : 1));
    }
  }
  return { labels, observed };
}
export function readPage(rows: Line[], vocabulary = ''): Line[] {
  const dict = (dictionary ??= lexicon());
  const terms = new Set(words(vocabulary.slice(0, 400)));
  const sources = rows.map((r) =>
    Array.from(new Set([r.text, r.alternative, r.close ?? '', r.detail ?? ''].filter(Boolean))),
  );
  const { labels, observed } = pageEvidence(rows, sources, dict);
  return rows.map((row, i) => {
    const readings = sources[i];
    const known = (w: string) =>
      dict.known.has(w) || terms.has(w) || (w.endsWith('s') && dict.known.has(w.slice(0, -1)));
    const joined = joinFragments(row.text, readings.slice(1), known);
    const suggested = propose(repairLabel(joined, labels), { dict, terms, observed });
    const aligned = alignWords(suggested, readings.slice(1), known);
    const { text, changes } = measurements(aligned, readings.slice(1));
    return {
      ...row,
      text,
      draft: text,
      changes,
      readings,
      checked: false,
      uncertain: row.uncertain || text !== row.text,
    };
  });
}
