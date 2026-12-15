const { readFileSync } = require('node:fs');
const { Buffer } = require('node:buffer');
const { registerHooks } = require('node:module');
const { fileURLToPath } = require('node:url');
const ts = require('typescript');
const { distance } = require('../ocr');

// Use the app's TypeScript context pass and its bundled dictionary on each page independently.
registerHooks({
  resolve(name, context, next) {
    if (context.parentURL?.endsWith('.ts') && name.startsWith('.')) return next(name + '.ts', context);
    return next(name, context);
  },
  load(url, context, next) {
    if (!url.endsWith('.ts')) return next(url, context);
    const source = ts.transpile(readFileSync(fileURLToPath(url), 'utf8'), {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS,
    });
    return { shortCircuit: true, source, format: 'commonjs' };
  },
});
const { readPage } = require('../../src/features/vision/context.ts');
const normalize = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
function read(path) {
  const lines = readFileSync(path, 'utf8').split(/\r?\n/).filter(Boolean);
  if (lines.length > 40) throw Error();
  const rows = lines.map((line) => {
    const cells = line.split('\t');
    if (line.length > 131072) throw Error();
    const encoded = cells.length === 5 ? cells.shift() : '';
    const spans = Object.fromEntries(
      encoded
        .split(';')
        .filter(Boolean)
        .map((t) => {
          const [key, values] = t.split('=');
          return [key, values.split(',').map(Number)];
        }),
    );
    if (cells.length !== 4 || cells.join('').length > 16384) throw Error();
    const [text, alternative, close, detail] = cells.map((s) => Buffer.from(s, 'base64').toString('utf8'));
    return { text, alternative, close, detail, spans };
  });
  return normalize(
    readPage(rows)
      .map((r) => r.text)
      .join(''),
  );
}
try {
  const totals = { characters: 0, before: 0, after: 0 };
  const files = process.argv.slice(2);
  if (!files.length || files.length % 3) throw Error();
  for (let i = 0; i < files.length; i += 3) {
    const target = normalize(readFileSync(files[i], 'utf8'));
    if (!target.length || target.length > 5000) throw Error();
    totals.characters += target.length;
    totals.before += distance(target, read(files[i + 1]));
    totals.after += distance(target, read(files[i + 2]));
  }
  console.log(totals);
} catch {
  console.error('Supply one or more groups of reference, baseline and candidate files.');
  process.exitCode = 1;
}
