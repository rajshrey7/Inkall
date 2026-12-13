export type Row = { text: string; label: string };
export type Model = { labels: string[]; languages: string[]; weights: Record<string, number[]> };

function features(text: string) {
  const [verb, prep, ...tail] = text.trim().split(/\s+/);
  const value = tail.join(' ');
  const units = value.toLowerCase().match(/[a-z]+|[°+#]+|[0-9]+(?:[.:][0-9]+)?/g) ?? [];
  const shape = units.map((t) => (/^\d+:\d+$/.test(t) ? 'clock' : /^\d/.test(t) ? '#' : 'w')).join('');
  const last = units.at(-1) ?? '';
  const keys = [
    'verb=' + verb,
    'prep=' + prep,
    'shape=' + shape,
    prep + '=' + shape,
    'suffix=' + last.slice(-3),
    'case=' + (/^[A-Z]/.test(value) ? 'upper' : 'lower'),
    ...units.filter((t) => !/^\d/.test(t)).map((t) => 'token=' + t),
  ];
  return [...new Set(keys)];
}

function probabilities(model: Model, keys: string[]) {
  const scores = model.labels.map(() => 0);
  for (const key of keys) {
    const weights = model.weights[key];
    if (weights) for (let i = 0; i < scores.length; i++) scores[i] += weights[i];
  }
  const max = Math.max(...scores);
  const exp = scores.map((v) => Math.exp(v - max));
  const sum = exp.reduce((a, b) => a + b, 0);
  return exp.map((v) => v / sum);
}

// Multiclass logistic regression. Full batch updates make fitting reproducible.
export function train(rows: Row[]): Model {
  const labels = [...new Set(rows.map((row) => row.label))].sort();
  if (labels.length < 2) throw Error('Need more than one class');
  const data = rows.map((row) => ({ keys: features(row.text), target: labels.indexOf(row.label) }));
  const vocabulary = [...new Set(data.flatMap((item) => item.keys))].sort();
  const zeros = (): Record<string, number[]> =>
    Object.fromEntries(vocabulary.map((k) => [k, labels.map(() => 0)]));
  // Learn a conservative vocabulary only from labelled language examples.
  const languages = [
    ...new Set(
      rows
        .filter((r) => r.label === 'language')
        .map((r) => r.text.split(' in ')[1])
        .filter(Boolean),
    ),
  ].sort();
  const model = { labels, languages, weights: zeros() };
  for (let epoch = 0; epoch < 200; epoch++) {
    const gradients = zeros();
    for (const { keys, target } of data) {
      const residuals = probabilities(model, keys);
      residuals[target] -= 1;
      for (const k of keys) {
        for (let j = 0; j < labels.length; j++) gradients[k][j] += residuals[j];
      }
    }
    for (const key of vocabulary) {
      const w = model.weights[key];
      for (let i = 0; i < w.length; i++) w[i] -= 1.5 * (gradients[key][i] / data.length + 0.001 * w[i]);
    }
  }
  for (const w of Object.values(model.weights)) {
    for (let i = 0; i < w.length; i++) w[i] = Math.round(w[i] * 10000) / 10000;
  }
  return model;
}

export function predict(model: Model, text: string) {
  const keys = features(text);
  const scores = probabilities(model, keys);
  const best = Math.max(...scores);
  // The threshold is a conservative routing heuristic, not a calibrated probability.
  return { label: best >= 0.65 ? model.labels[scores.indexOf(best)] : 'other', score: best };
}
