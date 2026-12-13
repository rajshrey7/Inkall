// Node 24 strips types. Resolve the app's extensionless TypeScript imports locally.
const { Buffer } = require('node:buffer');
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
const { train } = require('./classifier.ts');
const { experimental } = require('./selector.ts');
const training = require('./phrases');
const model = train(training);
module.exports = {
  fromNotes,
  candidate: (notes) => experimental(model, notes),
  bytes: Buffer.byteLength(JSON.stringify(model)),
  count: training.length,
};
