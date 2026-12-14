const { readFileSync } = require('node:fs');
const { scoreScans } = require('./ocr');
const synthetic = [
  {
    reference: 'Encapsulation hides data.',
    original: 'EncapsuIation hides data.',
    enhanced: 'Encapsulation hides data.',
  },
  { reference: 'A byte has 8 bits.', original: 'A byte has B bits.', enhanced: 'A byte has 8 bits.' },
  { reference: 'Heat at 35 °C.', original: 'Heat at 35 C.', enhanced: 'Heat at 35 °C' },
  { reference: 'Polymorphism', original: '', enhanced: 'Polymorphisrn' },
];
const path = process.argv[2];
try {
  const pages = path ? JSON.parse(readFileSync(path, 'utf8')) : synthetic;
  console.log(path ? 'Local paired transcripts' : 'Synthetic scoring demo only. Android OCR has not run.');
  console.table(scoreScans(pages));
} catch {
  // JSON.parse errors can include private source text. Never print the exception.
  console.error(
    'Expected a readable JSON array of reference, original and enhanced strings. See research/README.md.',
  );
  process.exitCode = 1;
}
