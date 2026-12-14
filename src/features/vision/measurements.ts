// A reading ending in 9 and a reading ending in a handwritten g can look alike.
// Never infer the unit from the topic or from another line.
type Decimal = { start: number; raw: string; digits: string; unit: string };
export type Choice = { from: string; to: string; source: number };

function decimals(text: string): Decimal[] {
  const pattern = /(^|[\s;:(])((?:\d+)?\.\d+)([ \t]*(?:mg|kg|g|ml|l|cm|mm|%|9))?(?![\w.])/gi;
  return Array.from(text.matchAll(pattern), (match) => ({
    start: match.index! + match[1].length,
    raw: match[2] + (match[3] ?? ''),
    digits: match[2],
    unit: match[3]?.trim() ?? '',
  }));
}

function compatible(a: Decimal, b: Decimal) {
  if (b.unit !== 'g' || !/^\d+\.\d+$/.test(b.digits)) return false;
  if (a.unit === '9') return a.digits === b.digits;
  if (!a.unit) return a.digits === b.digits + '9';
  return false;
}

function candidate(base: Decimal[], index: number, views: Decimal[][]) {
  const a = base[index];
  const evidence = new Map<string, Choice>();
  if (base.filter((item) => item.raw === a.raw).length !== 1) return;
  for (const [i, view] of views.entries()) {
    if (!view[index] || (view.length !== base.length && index !== 0)) continue;
    const other = view[index];
    if (!other.unit || other.unit === '9') continue;
    if (!compatible(a, other)) return;
    if (!evidence.has(other.digits))
      evidence.set(other.digits, { from: a.raw, to: other.raw, source: i + 2 });
  }
  if (evidence.size === 1) return [...evidence.values()][0];
}

export function measurements(original: string, others: string[]) {
  const base = decimals(original),
    views = others.map(decimals);
  const changes: Choice[] = [];
  let text = original;
  for (let i = base.length - 1; i >= 0; i--) {
    const change = candidate(base, i, views);
    if (!change) continue;
    const { start } = base[i];
    text = text.slice(0, start) + change.to + text.slice(start + change.from.length);
    changes.unshift(change);
  }
  return { text, changes };
}
