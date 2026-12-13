// Original English evaluation notes. Each expected card is [question, answer].
// Empty expectations mean abstain. These examples are never used for fitting.
const controls = [
  ['A byte has eight bits.', 'How many bits does a byte have?', 'eight'],
  ['SQL: Structured Query Language', 'What does SQL stand for?', 'Structured Query Language'],
  ['An array can store multiple values.', 'What can an array store?', 'multiple values'],
  ['A queue follows FIFO.', 'Which ordering principle does a queue follow?', 'FIFO'],
  [
    'A compiler converts source code into machine code.',
    'What does a compiler convert source code into?',
    'machine code',
  ],
  [
    'The time complexity of binary search is O(log n).',
    'What is the time complexity of binary search?',
    'O(log n)',
  ],
  [
    'A primary key uniquely identifies each row in a table.',
    'What uniquely identifies each row in a table?',
    'A primary key',
  ],
  [
    'During photosynthesis, plants absorb carbon dioxide.',
    'During photosynthesis, what do plants absorb?',
    'carbon dioxide',
  ],
  ['The heart has four chambers.', 'How many chambers does the heart have?', 'four'],
  ['Water boils at 100 °C at sea level.', 'At what temperature does water boil?', '100 °C at sea level'],
  ['The study of plants is called botany.', 'What is the study of plants called?', 'botany'],
  ['A binary tree has at most two children.', 'How many children does a binary tree have?', 'at most two'],
  [
    'Static methods are called without creating an object.',
    'Static methods are called without _____.',
    'creating an object',
  ],
  [
    'Q: What does RAM stand for?\nA: Random Access Memory',
    'What does RAM stand for?',
    'Random Access Memory',
  ],
  ['Leaves absorb\ncarbon dioxide.', 'What do leaves absorb?', 'carbon dioxide'],
  ['The capital of Japan is Tokyo.', 'What is the capital of Japan?', 'Tokyo'],
];

const context = [
  ['The script was written in Python.', 'Which language was the script written in?', 'Python'],
  ['The query was written in SQL.', 'Which language was the query written in?', 'SQL'],
  ['The driver was implemented in C++.', 'Which language was the driver implemented in?', 'C++'],
  ['The poem was written in Bengali.', 'Which language was the poem written in?', 'Bengali'],
  ['The book was written in London.', 'Where was the book written?', 'in London'],
  ['The letter was written in 1857.', 'When was the letter written?', '1857'],
  ['The sample was heated for 25 minutes.', 'How long was the sample heated?', '25 minutes'],
  ['The seedlings were observed for six weeks.', 'How long were the seedlings observed?', 'six weeks'],
  ['The circuit was tested for 3.5 hours.', 'How long was the circuit tested?', '3.5 hours'],
  ['The sensor was calibrated at −20 °C.', 'At what temperature was the sensor calibrated?', '−20 °C'],
  ['The mixture was heated at 340 K.', 'At what temperature was the mixture heated?', '340 K'],
  ['The vaccine was stored at 4 °C.', 'At what temperature was the vaccine stored?', '4 °C'],
  ['The observatory was built in Jaipur.', 'Where was the observatory built?', 'in Jaipur'],
  ['The samples were stored in a freezer.', 'Where were the samples stored?', 'in a freezer'],
  ['The rocket was launched at sunrise.', 'When was the rocket launched?', 'sunrise'],
  ['The meeting was held on Monday.', 'When was the meeting held?', 'Monday'],
  ['The alarm was triggered at 09:45.', 'When was the alarm triggered?', '09:45'],
  ['The treaty was signed on 15 August 1947.', 'When was the treaty signed?', '15 August 1947'],
];

const challenge = [
  [
    'A catalyst speeds up a reaction without being consumed.',
    'What does a catalyst speed up without being consumed?',
    'a reaction',
  ],
  [
    'The normal human body temperature is about 37 °C.',
    'What is the normal human body temperature?',
    'about 37 °C',
  ],
  ['The SI unit of current is the ampere.', 'What is the SI unit of current?', 'the ampere'],
  [
    'The Earth completes one revolution around the Sun in about 365 days.',
    'How long does the Earth take to complete one revolution around the Sun?',
    'about 365 days',
  ],
  [
    'A capacitor stores electrical energy in an electric field.',
    'What does a capacitor store in an electric field?',
    'electrical energy',
  ],
  [
    'In a linked list, each node contains data and a link.',
    'In a linked list, what does each node contain?',
    'data and a link',
  ],
  [
    'Copper conducts electricity because it has mobile electrons.',
    'Why does copper conduct electricity?',
    'it has mobile electrons',
  ],
  [
    'HTTP stands for Hypertext Transfer Protocol.',
    'What does HTTP stand for?',
    'Hypertext Transfer Protocol',
  ],
  ['A compiler checks syntax and types.', 'What does a compiler check?', 'syntax and types'],
  ['Oxygen is released during photosynthesis.', 'When is oxygen released?', 'during photosynthesis'],
];

const skip = [
  'Chapter 3: Introduction\nPage 15',
  'A stack stores',
  'What is recursion?',
  'It was built in 1999.',
  'It was written in Spanish.',
  'The jar was stored at � °C.',
  'The sample was heated for ...',
  'The results were recorded in',
  'The circuit was tested for three hours. The circuit was tested for five hours.',
  'A byte has eight bits. A byte has ten bits.',
  'Refer to the above diagram.',
  'The signal was recorded at 5 V or maybe 6 V.',
];

function single(group, rows) {
  return rows.map(([notes, front, back]) => ({ group, notes, expected: [[front, back]] }));
}
module.exports = [
  ...single('control', controls),
  ...single('context', context),
  ...single('challenge', challenge),
  ...skip.map((notes) => ({ group: 'skip', notes, expected: [] })),
  {
    group: 'multiple',
    notes: 'An operating system manages memory and controls access to hardware.',
    expected: [
      ['What does an operating system manage?', 'memory'],
      ['What does an operating system control?', 'access to hardware'],
    ],
  },
  {
    group: 'multiple',
    notes: 'Leaves absorb carbon dioxide. Roots absorb water. Leaves absorb carbon dioxide.',
    expected: [
      ['What do leaves absorb?', 'carbon dioxide'],
      ['What do roots absorb?', 'water'],
    ],
  },
  {
    group: 'multiple',
    notes: 'The play was written in English. The play was performed in Paris.',
    expected: [
      ['Which language was the play written in?', 'English'],
      ['Where was the play performed?', 'in Paris'],
    ],
  },
];
