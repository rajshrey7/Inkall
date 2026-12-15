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

// A leading dot may be intentional. Offer a different reading only when
// the unit, fraction and following label all match a unique source span.
function labelled(text: string) {
  const pattern = /(?:^|[;:(]|\s)(\d*[.]\d+)[ \t]*(mg|kg|g|ml|l|cm|mm|%)[ \t]+([a-z]{3,22})\b/gi;
  return Array.from(text.matchAll(pattern), (m) => ({
    digits: m[1],
    key: m[2] + ' ' + m[3].toLowerCase(),
    start: m.index! + m[0].indexOf(m[1]),
  })).filter((field) => !/[\d.,+−-]\s+$/.test(text.slice(0, field.start)));
}

export function measurementReview(text: string, scans: string[]) {
  const ambiguous = decimals(text)
    .filter((d) => d.unit === '9')
    .map((d) => d.raw);
  const fields = labelled(text);
  const views = scans.map(labelled);
  const options = [];
  for (const field of fields) {
    if (!field.digits.startsWith('.') || fields.filter((f) => f.key === field.key).length !== 1) continue;
    const matches = views.map((view) => view.filter((f) => f.key === field.key));
    if (matches.some((view) => view.length > 1)) continue;
    const digits = new Set(
      matches
        .flat()
        .map((f) => f.digits)
        .filter((d) => d !== field.digits),
    );
    const [value] = digits;
    if (digits.size !== 1 || !value.endsWith(field.digits) || value.startsWith('.')) continue;
    const source = matches.findIndex((view) => view[0]?.digits === value) + 1;
    options.push({
      source,
      from: field.digits,
      to: value,
      label: field.key,
      text: text.slice(0, field.start) + value + text.slice(field.start + field.digits.length),
    });
  }
  return { ambiguous, options };
}
