// Exact Levenshtein distance. Keep only a single row of the alignment matrix.
function distance(reference, observed) {
  if (observed.length > reference.length) return distance(observed, reference);
  const row = Uint32Array.from({ length: observed.length + 1 }, (_, i) => i);
  for (let i = 1; i <= reference.length; i++) {
    let diagonal = row[0];
    row[0] = i;
    for (let j = 1; j <= observed.length; j++) {
      const previous = row[j];
      const swap = diagonal + Number(reference[i - 1] !== observed[j - 1]);
      row[j] = Math.min(row[j - 1] + 1, previous + 1, swap);
      diagonal = previous;
    }
  }
  return row[observed.length];
}

function normalize(text) {
  if (typeof text !== 'string' || text.length > 5000) throw Error('Invalid transcription');
  return text.normalize('NFC').trim().replace(/\s+/gu, ' ');
}
const words = (text) => (text ? text.split(' ') : []);
function scoreScans(pages) {
  if (!Array.isArray(pages) || !pages.length) throw Error('Missing pages');
  const totals = { original: { chars: 0, words: 0, blank: 0 }, enhanced: { chars: 0, words: 0, blank: 0 } };
  let characters = 0;
  let tokens = 0;
  for (const page of pages) {
    const reference = normalize(page.reference);
    if (!reference) throw Error('Empty reference');
    characters += [...reference].length;
    tokens += words(reference).length;
    for (const name of Object.keys(totals)) {
      const text = normalize(page[name]);
      totals[name].chars += distance([...reference], [...text]);
      totals[name].words += distance(words(reference), words(text));
      totals[name].blank += Number(!text);
    }
  }
  return Object.entries(totals).map(([pass, row]) => ({
    pass,
    pages: pages.length,
    blank: row.blank,
    characterErrors: row.chars,
    characters,
    cer: row.chars / characters,
    wordErrors: row.words,
    words: tokens,
    wer: row.words / tokens,
  }));
}
module.exports = { distance, scoreScans };
