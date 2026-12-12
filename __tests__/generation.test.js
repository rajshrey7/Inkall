const { test, expect } = require('@jest/globals');
const { generateDefinitions } = require('../src/features/generation');
const { fromNotes } = require('../src/features/generation/rules');
test('recognizes term definitions, skips incomplete lines and removes duplicate pairs', () => {
  const input =
    'Stack: Last in, first out\r\n• Queue - First in, first out\nStack: last in, first out\nHeading\nEmpty:   ';
  expect(generateDefinitions(input)).toEqual([
    { front: 'What is Stack?', back: 'Last in, first out' },
    { front: 'What is Queue?', back: 'First in, first out' },
  ]);
});
test('supports ordinary paragraphs, mixed notes and repeated lines', () => {
  expect(
    fromNotes(
      'Paris is the capital of France. CPU stands for central processing unit.\nParis is the capital of France.\nStack: LIFO',
    ),
  ).toEqual([
    { front: 'What is Paris?', back: 'the capital of France' },
    { front: 'What does CPU stand for?', back: 'central processing unit' },
    { front: 'What is Stack?', back: 'LIFO' },
  ]);
  expect(fromNotes('India gained independence in 1947.')).toEqual([
    { front: 'India gained independence in _____.', back: '1947' },
  ]);
  expect(fromNotes('Heading\nEmpty:  \n')).toEqual([]);
});
