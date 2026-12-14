const process = require('node:process');
const fs = require('fs'),
  ts = require('typescript');
require.extensions['.ts'] = (mod, name) =>
  mod._compile(
    ts.transpile(fs.readFileSync(name, 'utf8'), {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS,
    }),
    name,
  );
const { wordChoices } = require('../../src/features/vision/wordChoices.ts');
const dict = new Set(
  [10, 20, 35, 40, 50, 55, 60, 70]
    .flatMap((n) => require('wordlist-english/english-words-' + n + '.json'))
    .filter((w) => /^[a-z]{4,22}$/.test(w)),
);
const words = [...dict].sort();
const rows = fs
  .readFileSync(process.argv[2], 'utf8')
  .trim()
  .split('\n')
  .map((s) => JSON.parse(s));
for (let k of [1, 2]) {
  let exact = 0,
    first = 0,
    top = 0,
    shown = 0,
    inDict = 0;
  for (const row of rows) {
    const truth = row[0];
    const [text, scores] = row[k];
    const alt = wordChoices(text, scores, words, (s) => dict.has(s));
    exact += +(text === truth);
    first += +((alt[0] || text) === truth);
    top += +(text === truth || alt.includes(truth));
    shown += +(alt.length > 0);
    inDict += +dict.has(truth);
  }
  console.log({ k, exact, first, top, shown, inDict });
}
