const { test, expect } = require('@jest/globals');
const { fromNotes } = require('../src/features/generation/rules');
const { generate, parseAI } = require('../src/features/generation/generate');
const { previewDraft, swapWording } = require('../src/features/generation/alternatives');
const { facts } = require('../src/features/generation/facts');
const { generateQuiz } = require('../src/features/quiz/generator');
test.each([
  ['The Indian Constitution was adopted in 1949.', 'When was the Indian Constitution adopted?', '1949'],
  ['The assembly was held in Delhi.', 'Where was the assembly held?', 'in Delhi'],
  [
    'The World Wide Web was invented by Tim Berners-Lee.',
    'Who invented the World Wide Web?',
    'Tim Berners-Lee',
  ],
  ['An array can store multiple values.', 'What can an array store?', 'multiple values'],
  ['A process is a program in execution.', 'What is a process?', 'a program in execution'],
  [
    'The process of removing redundant data is called normalization.',
    'What is the process of removing redundant data called?',
    'normalization',
  ],
  ['The function of the heart is to pump blood.', 'What is the function of the heart?', 'to pump blood'],
  [
    'The software development process consists of several phases.',
    'What does the software development process consist of?',
    'several phases',
  ],
  [
    'During photosynthesis, plants absorb carbon dioxide.',
    'During photosynthesis, what do plants absorb?',
    'carbon dioxide',
  ],
  [
    'A primary key uniquely identifies each row in a table.',
    'What uniquely identifies each row in a table?',
    'A primary key',
  ],
  ['A binary tree has at most two children.', 'How many children does a binary tree have?', 'at most two'],
  ['Water boils at 100 °C at sea level.', 'At what temperature does water boil?', '100 °C at sea level'],
  ['SQL: Structured Query Language', 'What does SQL stand for?', 'Structured Query Language'],
  [
    'The SQL command used to retrieve data is SELECT.',
    'Which SQL command is used to retrieve data?',
    'SELECT',
  ],
  ['DNA is found in the nucleus.', 'Where is DNA found?', 'in the nucleus'],
  [
    'The value of acceleration due to gravity is 9.8 m/s².',
    'What is the value of acceleration due to gravity?',
    '9.8 m/s²',
  ],
  ['An abstract class cannot be instantiated.', '_____ cannot be instantiated.', 'An abstract class'],
  [
    'Static methods are called without creating an object.',
    'Static methods are called without _____.',
    'creating an object',
  ],
  [
    'Binary search is faster than linear search on sorted arrays.',
    'Binary search is _____ than linear search on sorted arrays.',
    'faster',
  ],
])('turns a clean sentence into a focused card — %s', (text, front, back) => {
  expect(fromNotes(text)).toEqual([{ front, back }]);
});
test('splits separate predicates without breaking lists of objects', () => {
  expect(fromNotes('An operating system manages memory and controls access to hardware.')).toEqual([
    { front: 'What does an operating system manage?', back: 'memory' },
    { front: 'What does an operating system control?', back: 'access to hardware' },
  ]);
  expect(fromNotes('A compiler checks syntax and types.')).toEqual([
    { front: 'What does a compiler check?', back: 'syntax and types' },
  ]);
  expect(fromNotes('A stack stores names and numbers.')[0].back).toBe('names and numbers');
});
test('model wording cannot override the date, grammar or full answer from the source', () => {
  const text =
    'The assembly was held in 1949. Leaves absorb carbon dioxide. An array can store multiple values.';
  const cards = parseAI(
    JSON.stringify({
      cards: [
        { question: 'Where was the assembly held?', answer: '1949' },
        { question: 'What does leaves absorb?', answer: 'dioxide' },
        { question: 'What do an array can store?', answer: 'multiple values' },
      ],
    }),
    text,
  );
  expect(cards).toEqual(fromNotes(text).map((card) => ({ ...card, source: 'llm' })));
});
test('keeps the original wording for an unfamiliar relationship with a unique AI-selected phrase', () => {
  const text = 'The enzyme catalyzes the breakdown of lactose.';
  const cards = parseAI(
    JSON.stringify({
      cards: [{ question: 'What the enzyme catalyzes?', answer: 'the breakdown of lactose' }],
    }),
    text,
  );
  expect(cards).toEqual([
    { front: 'The enzyme catalyzes _____.', back: 'the breakdown of lactose', source: 'llm' },
  ]);
});
test('manual questions stay intact and a different fact cannot be substituted by the AI', async () => {
  expect(fromNotes('Q: Which algorithm should I revise?\nA: Merge sort')).toEqual([
    { front: 'Which algorithm should I revise?', back: 'Merge sort' },
  ]);
  const ai = {
    complete: async () =>
      JSON.stringify({ cards: [{ question: 'What does a queue store?', answer: 'carbon dioxide' }] }),
  };
  const result = await generate('Leaves absorb carbon dioxide.', ai, { aborted: false });
  expect(result.value.cards).toEqual([{ front: 'What do leaves absorb?', back: 'carbon dioxide' }]);
});
test('switching wording leaves the answer and original notes intact and the quiz keeps one blank', () => {
  const text = 'During photosynthesis, plants absorb carbon dioxide.';
  const draft = previewDraft(fromNotes(text)[0], facts(text));
  const swapped = swapWording(draft);
  expect(swapped.card.front).toBe('During photosynthesis, plants absorb _____.');
  expect(swapped.card.back).toBe('carbon dioxide');
  expect(swapped.quote).toBe(text);
  expect(swapWording(swapped)).toEqual(draft);
  const quiz = generateQuiz([{ ...swapped.card, id: '1' }]).value;
  expect(quiz[0].prompt).toBe(swapped.card.front);
  expect(quiz[0].answer).toBe('carbon dioxide');
});
test('ambiguous occurrences and invented answers have no original-wording alternative', () => {
  const c = { front: 'Which substance?', back: 'water' };
  expect(previewDraft(c, ['Water from water vapor becomes water.']).alternate).toBeUndefined();
  expect(previewDraft(c, ['Plants produce oxygen.']).alternate).toBeUndefined();
});
test('quiz blanks preserve technical names and keep measurement conditions visible', () => {
  const quiz = (back) => generateQuiz([{ id: '1', front: 'What is the required value?', back }]).value[0];
  expect(quiz('100 °C at sea level')).toMatchObject({
    prompt: 'What is the required value?\n____ at sea level',
    answer: '100 °C',
  });
  expect(quiz('9.8 m/s² near Earth')).toMatchObject({
    prompt: 'What is the required value?\n____ near Earth',
    answer: '9.8 m/s²',
  });
  expect(quiz('a public static method').answer).toBe('a public static method');
});
test('the model cannot cherry-pick one of two conflicting answers', () => {
  const draft = JSON.stringify({
    cards: [{ question: 'How many bits does a byte have?', answer: 'eight' }],
  });
  expect(parseAI(draft, 'A byte has eight bits.')).toEqual([
    { front: 'How many bits does a byte have?', back: 'eight', source: 'llm' },
  ]);
  expect(parseAI(draft, 'A byte has eight bits. A byte has ten bits.')).toEqual([]);
});
test('questions in notes and subordinate clauses keep their intended meaning', () => {
  expect(fromNotes('What does CPU stand for? : Central Processing Unit')).toEqual([
    { front: 'What does CPU stand for?', back: 'Central Processing Unit' },
  ]);
  expect(fromNotes('A function returns a value that is stored in memory.')).toEqual([
    { front: 'What does a function return?', back: 'a value that is stored in memory' },
  ]);
});
