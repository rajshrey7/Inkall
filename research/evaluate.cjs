const { fromNotes, candidate, bytes, count } = require('./load.cjs');
const examples = require('./cards');
const { evaluate } = require('./score');
function report(name, generate, cases = examples) {
  const { scores, failures } = evaluate(cases, generate);
  console.log(name);
  console.table(scores);
  if (process.argv.includes('--details')) {
    for (const { notes, missing, extra } of failures)
      console.log(JSON.stringify({ notes, missing, extra }));
  }
}
report('Quick cards (no model)', fromNotes);
console.log(count, 'training phrases,', bytes, 'bytes of fitted JSON in memory');
report('Experimental question selector + Quick cards', candidate);
const check = require('./check');
report('Fresh checks · Quick cards', fromNotes, check);
report('Fresh checks · Experimental', candidate, check);
