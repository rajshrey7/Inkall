const { test, expect } = require('@jest/globals');
const { generateDefinitions } = require('../src/features/generation');
const { fromNotes } = require('../src/features/generation/rules');
test('recognizes term definitions, skips incomplete lines and removes duplicate pairs', () => {
  const input =
    'Stack: Last in, first out\r\n• Queue - First in, first out\nStack: last in, first out\nHeading\nEmpty:   ';
  expect(generateDefinitions(input)).toEqual([
    { front: 'In what order are elements removed from a stack?', back: 'Last in, first out' },
    { front: 'In what order are elements removed from a queue?', back: 'First in, first out' },
  ]);
});
test('supports ordinary paragraphs, mixed notes and repeated lines', () => {
  expect(
    fromNotes(
      'Paris is the capital of France. CPU stands for central processing unit.\nParis is the capital of France.\nStack: LIFO',
    ),
  ).toEqual([
    { front: 'What is the capital of France?', back: 'Paris' },
    { front: 'What does CPU stand for?', back: 'central processing unit' },
    { front: 'In what order are elements removed from a stack?', back: 'LIFO' },
  ]);
  expect(fromNotes('India gained independence in 1947.')).toEqual([
    { front: 'India gained independence in _____.', back: '1947' },
  ]);
  expect(fromNotes('Heading\nEmpty:  \n')).toEqual([]);
});
test('keeps complete answers, handles wrapped notes and asks about purpose and location', () => {
  expect(
    fromNotes(
      'Leaves absorb\ncarbon dioxide. Plants use sunlight to make food. Photosynthesis occurs in chloroplasts.',
    ),
  ).toEqual([
    { front: 'What do leaves absorb?', back: 'carbon dioxide' },
    { front: 'What do plants use to make food?', back: 'sunlight' },
    { front: 'Where does photosynthesis occur?', back: 'in chloroplasts' },
  ]);
  expect(fromNotes('A stack stores elements in last-in, first-out order.')[0]).toEqual({
    front: 'In what order does a stack store elements?',
    back: 'last-in, first-out order',
  });
});
test('keeps explicit questions and drops boilerplate, vague fragments and conflicting answers', () => {
  const result = fromNotes(
    'Chapter 3: Basics\nName the following terms from the passage\nPage 15\nIt is complicated.\nCPU: X\nCPU: Y\nQ: What does RAM stand for?\nA: Random Access Memory',
  );
  expect(result).toEqual([{ front: 'What does RAM stand for?', back: 'Random Access Memory' }]);
});
test('asks for specific counts and conversions', () => {
  expect(
    fromNotes('A byte has 8 bits. Photosynthesis converts light energy into chemical energy.'),
  ).toEqual([
    { front: 'How many bits does a byte have?', back: '8' },
    { front: 'What does photosynthesis convert light energy into?', back: 'chemical energy' },
  ]);
});
