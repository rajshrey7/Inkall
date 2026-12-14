const { readFileSync } = require('node:fs');
const { fromNotes, candidate } = require('./load.cjs');
const demo =
  'The script was written in Python. The sample was heated for 25 minutes. The book was written in London.';
function show(title, cards) {
  console.log(title);
  if (!cards.length) console.log('No cards.');
  for (const { front, back } of cards) {
    console.log('  ' + front);
    console.log('  → ' + back + '\n');
  }
}
function preview(path) {
  const notes = path ? readFileSync(path, 'utf8').trim() : demo;
  if (!notes || notes.length > 10000 || /\p{Cc}/u.test(notes.replace(/[\t\n\r]/gu, ''))) throw Error();
  show('Quick cards', fromNotes(notes));
  show('Experimental', candidate(notes));
}
try {
  preview(process.argv[2]);
} catch {
  console.error('Use a readable plain-text UTF-8 file of 1–10,000 characters.');
  process.exitCode = 1;
}
