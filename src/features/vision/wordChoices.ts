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
