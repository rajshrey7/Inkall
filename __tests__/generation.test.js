const { test, expect } = require('@jest/globals');
const { execFileSync } = require('node:child_process');
const process = require('node:process');

test('recognizes term definitions, skips incomplete lines and removes duplicate pairs', () => {
  const script = `
    import { generateDefinitions } from './src/features/generation/index.ts';
    console.log(JSON.stringify(generateDefinitions(process.argv[1])));
  `;
  const input =
    'Stack: Last in, first out\r\n• Queue - First in, first out\nStack: last in, first out\nHeading\nEmpty:   ';
  const result = execFileSync(
    process.execPath,
    ['--input-type=module', '-e', script, input],
    { encoding: 'utf8' },
  );
  expect(JSON.parse(result)).toEqual([
    { front: 'What is Stack?', back: 'Last in, first out' },
    { front: 'What is Queue?', back: 'First in, first out' },
  ]);
});
