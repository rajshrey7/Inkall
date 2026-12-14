// Fresh checks written after choosing the model and thresholds. Keep the failures.
const pairs = [
  [
    'The application was developed in Kotlin.',
    'Which language was the application developed in?',
    'Kotlin',
  ],
  ['The essay was published in French.', 'Which language was the essay published in?', 'French'],
  ['The manual was printed in Pune.', 'Where was the manual printed?', 'in Pune'],
  ['The letter was written in Madrid.', 'Where was the letter written?', 'in Madrid'],
  ['The message was encoded in binary.', 'How was the message encoded?', 'in binary'],
  ['The object was held for 90 seconds.', 'How long was the object held?', '90 seconds'],
  ['The samples were monitored for seven months.', 'How long were the samples monitored?', 'seven months'],
  ['The cable was tested for faults.', 'What was the cable tested for?', 'faults'],
  ['The culture was incubated at 37°C.', 'At what temperature was the culture incubated?', '37°C'],
  ['The isotope was kept at 1.8 K.', 'At what temperature was the isotope kept?', '1.8 K'],
  ['The device was rated at 12 V.', 'At what voltage was the device rated?', '12 V'],
  ['The findings were published on Thursday.', 'When were the findings published?', 'Thursday'],
  ['The manuscript was written in 1512.', 'When was the manuscript written?', '1512'],
  ['The experiment was started at dawn.', 'When was the experiment started?', 'dawn'],
  ['The fossils were found in sedimentary rocks.', 'Where were the fossils found?', 'in sedimentary rocks'],
  ['The meeting was held at the university.', 'Where was the meeting held?', 'at the university'],
  ['Data is measured in bytes.', 'In what units is data measured?', 'bytes'],
  ['The results were based on observations.', 'What were the results based on?', 'observations'],
  ['The resistor limits current.', 'What does the resistor limit?', 'current'],
  ['A router connects networks.', 'What does a router connect?', 'networks'],
];
module.exports = pairs.map(([notes, front, back]) => ({
  group: 'fresh',
  notes,
  expected: [[front, back]],
}));
