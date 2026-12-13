// Node 24 strips types. Resolve the app's extensionless TypeScript imports locally.
const { registerHooks } = require('node:module');
const { existsSync } = require('node:fs');
const { fileURLToPath } = require('node:url');
registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith('.') && context.parentURL?.endsWith('.ts')) {
      const path = new URL(specifier + '.ts', context.parentURL);
      if (existsSync(fileURLToPath(path))) return next(path.href, context);
    }
    return next(specifier, context);
  },
});
const { fromNotes } = require('../src/features/generation/rules.ts');
const examples = require('./cards');
const { evaluate } = require('./score');
function report(name, generate) {
  const { scores, failures } = evaluate(examples, generate);
  console.log(name);
  console.table(scores);
  if (process.argv.includes('--details')) {
    for (const { notes, missing, extra } of failures)
      console.log(JSON.stringify({ notes, missing, extra }));
  }
}
report('Quick cards (no model)', fromNotes);
