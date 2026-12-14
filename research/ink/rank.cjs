const process = require('node:process');
const ts = require(process.cwd() + '/node_modules/typescript'),
  fs = require('fs');
require.extensions['.ts'] = (mod, name) =>
  mod._compile(
    ts.transpile(fs.readFileSync(name, 'utf8'), {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS,
    }),
    name,
  );
const { lineFeatures } = require('./ranking.ts');
const { dictionaryWord, readPage } = require('../../src/features/vision/context.ts');
const { distance } = require('../../src/features/vision/spelling.ts');
const clean = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const [train, ...tests] = process.argv.slice(2);
function load(file) {
  const pages = JSON.parse(fs.readFileSync(file, 'utf8'));
  return pages.flatMap(({ rows, reference }) => {
    if (rows.length !== reference.length) throw Error('Unaligned lines');
    const ranked = weights.some(Boolean) ? readPage(rows.map(reorder)) : rows;
    return readPage(rows).map((r, i) => {
      const truth = clean(reference[i]);
      const scans = r.readings;
      const error = (s) => distance(clean(s), truth);
      return {
        n: truth.length,
        after: error(ranked[i].text),
        draft: error(r.text),
        alts: scans.map((s) => ({ s, x: lineFeatures(s, scans, dictionaryWord), e: error(s) })),
      };
    });
  });
}
const weights = Array(12).fill(0);
const score = (x) => x.reduce((sum, v, j) => sum + v * weights[j], 0);
const samples = load(train);
const pairs = samples.flatMap(({ alts }) =>
  alts.flatMap((a) => alts.filter((b) => b.e > a.e).map((b) => a.x.map((v, i) => v - b.x[i]))),
);
for (let epoch = 0; epoch < 500; epoch++) {
  const grad = weights.map((w) => -0.02 * w);
  for (const x of pairs) {
    const p = 1 / (1 + Math.exp(score(x)));
    x.forEach((v, i) => (grad[i] += (v * p) / pairs.length));
  }
  weights.forEach((w, i) => (weights[i] = w + 0.025 * grad[i]));
}
if (!pairs.length) throw Error('No training pairs');
if (process.env.RANK_OUTPUT)
  fs.writeFileSync(process.env.RANK_OUTPUT, JSON.stringify({ version: 1, weights }, null, 2), {
    flag: 'wx',
  });
for (const file of [train, ...tests]) {
  const data = load(file);
  const stats = { n: 0, after: 0, base: 0, draft: 0, rank: 0, best: 0, win: 0, loss: 0 };
  for (const { alts, n, draft, after } of data) {
    const pick = alts.reduce((a, b) => (score(a.x) >= score(b.x) ? a : b));
    stats.n += n;
    stats.after += after;
    stats.base += alts[0].e;
    stats.draft += draft;
    stats.rank += pick.e;
    stats.best += Math.min(...alts.map((a) => a.e));
    stats.win += +(pick.e < alts[0].e);
    stats.loss += +(pick.e > alts[0].e);
  }
  console.log(file, data.length, stats);
}

function reorder(r) {
  const scans = [...new Set([r.text, r.alternative, r.close, r.detail].filter(Boolean))];
  const best = scans.reduce((a, b) =>
    score(lineFeatures(a, scans, dictionaryWord)) >= score(lineFeatures(b, scans, dictionaryWord)) ? a : b,
  );
  const [text, alternative = '', close = '', detail = ''] = [best, ...scans.filter((s) => s !== best)];
  return { text, alternative, close, detail };
}
