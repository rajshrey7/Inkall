import { distance } from '../../src/features/vision/spelling';

export function lineFeatures(text: string, scans: string[], known: (word: string) => boolean) {
  const clean = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  const value = clean(text);
  const words = value.length ? (text.toLowerCase().match(/[a-z]+/g) ?? []) : [];
  const matches = words.filter((w) => known(w));
  const rest = scans.filter((s) => s !== text).map(clean);
  const costs = rest.map((s) => distance(value, s));
  return [
    value.length,
    words.length,
    matches.length,
    matches.join('').length,
    words.filter((w) => w.length === 1).length,
    text.replace(/[a-z0-9 ]/gi, '').length,
    costs.length ? Math.min(...costs) : 0,
    costs.reduce((a, b) => a + b, 0) / Math.max(1, costs.length),
    ...[0, 1, 2, 3].map((i) => Number(scans.indexOf(text) === i)),
  ];
}
