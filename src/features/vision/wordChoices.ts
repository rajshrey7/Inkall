import type { Line } from './service';
import { distance } from './spelling';
// CTC prefix beam search over the same sorted dictionary used for page spelling.
// Keep blank and non-blank endings separate so a repeated letter needs a break.
type Path = { prefix: string; blank: number; ink: number };
const mass = (path: Path) => path.blank + path.ink;

function prefixExists(words: string[], prefix: string) {
  let lo = 0,
    hi = words.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (words[mid] < prefix) lo = mid + 1;
    else hi = mid;
  }
  return words[lo]?.startsWith(prefix) ?? false;
}

function nextFrame(beam: Path[], scores: number[], start: number, words: string[]) {
  const paths = new Map<string, Path>();
  function path(prefix: string) {
    if (!paths.has(prefix)) paths.set(prefix, { prefix, blank: 0, ink: 0 });
    return paths.get(prefix)!;
  }
  const letters: number[] = [];
  for (let c = 1; c <= 26; c++) if (scores[start + c] > 0.00001) letters.push(c);
  for (const prev of beam) {
    const here = path(prev.prefix);
    here.blank += mass(prev) * scores[start];
    for (const c of letters) {
      const letter = String.fromCharCode(96 + c);
      const weight = scores[start + c];
      const repeat = prev.prefix.endsWith(letter);
      if (repeat) here.ink += prev.ink * weight;
      const candidate = prev.prefix + letter;
      if (candidate.length <= 22 && prefixExists(words, candidate))
        path(candidate).ink += (repeat ? prev.blank : mass(prev)) * weight;
    }
  }
  const top = Array.from(paths.values())
    .filter((p) => mass(p) > 0)
    .sort((a, b) => mass(b) - mass(a))
    .slice(0, 24);
  const scale = top.length ? mass(top[0]) : 1;
  for (const item of top) {
    item.blank /= scale;
    item.ink /= scale;
  }
  return top;
}

export function wordChoices(
  text: string,
  scores: number[],
  words: string[],
  known: (s: string) => boolean,
) {
  if (!/^[a-z]{4,22}$/i.test(text) || known(text.toLowerCase())) return [];
  if (
    !scores.length ||
    scores.length % 27 ||
    scores.length > 27 * 80 ||
    scores.some((v) => !Number.isFinite(v) || v < 0 || v > 1.00001)
  )
    return [];
  let beam: Path[] = [{ prefix: '', blank: 1, ink: 0 }];
  for (let i = 0; i < scores.length && beam.length; i += 27) beam = nextFrame(beam, scores, i, words);
  return beam
    .filter((p) => p.prefix.length >= 4 && known(p.prefix) && mass(p) >= 0.01)
    .slice(0, 3)
    .map((p) => p.prefix);
}

// Preserve the surrounding draft. Only a unique visual answer supported elsewhere
// on the page can change a draft. Other close readings remain tap-to-use.
export function recoverWords(
  text: string,
  row: Line,
  terms: Set<string>,
  seen: Set<string>,
  known: (key: string) => boolean,
  search: (key: string, scores: number[]) => string[],
  protectedWord: RegExp,
) {
  const hints: { from: string; to: string }[] = [];
  if (!row.spans || (row.word && /^[a-z]+$/i.test(text))) return { text, hints };
  const tokens = text.match(/\b[A-Za-z]{5,22}\b/g) ?? [];

  for (const token of tokens) {
    const key = token.toLowerCase();
    if (!/^[A-Z]?[a-z]+$/.test(token) || known(key) || terms.has(key) || protectedWord.test(key)) continue;
    if (key.endsWith('s') && known(key.slice(0, -1))) continue;
    if (
      tokens.filter((t) => t === token).length !== 1 ||
      !Object.prototype.hasOwnProperty.call(row.spans, token)
    )
      continue;
    const scores = row.spans[token];
    if (!Array.isArray(scores)) continue;
    const choices = search(token, scores);
    const supported = choices.filter((c) => seen.has(c) || terms.has(c));
    const candidate = supported.length === 1 ? supported[0] : choices[0];
    if (!candidate || protectedWord.test(candidate) || candidate.length < 5) continue;
    if (distance(key, candidate) * 3 > candidate.length || key.endsWith('s') !== candidate.endsWith('s'))
      continue;
    const to = key === token ? candidate : candidate[0].toUpperCase() + candidate.slice(1);
    if (choices.length === 1 && seen.has(candidate))
      text = text.replace(new RegExp('\\b' + token + '\\b'), to);
    else if (
      supported.includes(candidate) ||
      (choices.length === 1 && key.slice(0, 3) === candidate.slice(0, 3)) ||
      key.slice(-3) === candidate.slice(-3) ||
      key.slice(0, 4) === candidate.slice(0, 4)
    )
      hints.push({ from: token, to });
  }
  return { text, hints };
}
