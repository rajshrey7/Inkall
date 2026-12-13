const { test, expect } = require('@jest/globals');
const db = require('../test/database');
const { examTime, countdown } = require('../src/features/exams/calendar');
test('calendar countdown crosses midnight and year boundaries and persists per deck', async () => {
  const exam = examTime(new Date(2027, 0, 1));
  expect(countdown(exam, new Date(2026, 11, 30, 23))).toBe('Exam in 2 days');
  expect(countdown(exam, new Date(2026, 11, 31, 23))).toBe('Exam tomorrow');
  expect(countdown(exam, new Date(2027, 0, 1, 20))).toBe('Exam today');
  const { id } = (await db.storage.create('Math')).value;
  await require('../src/db').advanced.setExam(id, exam);
  db.restart();
  expect((await db.storage.list()).value[0].examDate).toBe(exam);
  await require('../src/db').advanced.setExam(id, null);
  expect((await db.storage.list()).value[0].examDate).toBeNull();
});
