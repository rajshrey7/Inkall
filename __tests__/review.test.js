const { test, expect } = require('@jest/globals');
const db = require('../test/database');
const { batch, restart } = db;
test('upgrades existing decks and persists scheduling and history across restarts', async () => {
  const saved = await db.storage.saveGenerated({ ...batch, deckName: 'DSA' });
  db.downgrade();
  db.file.exec(
    'ALTER TABLE card_states DROP COLUMN learning_steps; PRAGMA user_version = 1',
  );
  restart();
  const { reviewRepo } = require('../src/db');
  const now = Date.now();
  const queue = (await reviewRepo.queue(now)).value.due;
  expect(queue.map((item) => item.id)).toEqual(
    saved.value.map((card) => card.id),
  );
  const good = await reviewRepo.grade(queue[0], 3, now);
  const again = await reviewRepo.grade(queue[1], 1, now);
  expect(good.value.learningSteps).toBe(1);
  expect(again.value.due).toBeGreaterThan(now);
  expect(again.value.due).toBeLessThan(good.value.due);
  expect((await reviewRepo.grade(queue[0], 3, now)).error.code).toBe(
    'REVIEW_STALE',
  );
  restart();
  const reopened = require('../src/db').reviewRepo;
  expect((await reopened.queue(now)).value).toEqual({
    due: [],
    nextDue: again.value.due,
  });
  const next = (await reopened.queue(good.value.due)).value.due;
  expect(next.map((card) => card.id)).toEqual([queue[1].id, queue[0].id]);
  const repeated = await reopened.grade(next[1], 3, good.value.due);
  expect(repeated.value.reps).toBe(2);
  expect(repeated.value.state).toBe(2);
  expect(
    db.file
      .prepare('SELECT rating FROM reviews ORDER BY rowid')
      .all()
      .map((row) => row.rating),
  ).toEqual([3, 1, 3]);
});

test('failed review log writes roll back grading and suspended cards stay out of the queue', async () => {
  await db.storage.saveGenerated({ ...batch, deckName: 'DSA' });
  const { reviewRepo } = require('../src/db');
  db.file.exec("UPDATE cards SET suspended = 1 WHERE back = 'FIFO'");
  const now = Date.now();
  const due = (await reviewRepo.queue(now)).value.due;
  expect(due).toHaveLength(1);
  db.file.exec(
    "CREATE TRIGGER fail_log BEFORE INSERT ON reviews BEGIN SELECT RAISE(ABORT, 'fail'); END",
  );
  expect((await reviewRepo.grade(due[0], 4, now)).ok).toBe(false);
  expect((await reviewRepo.queue(now)).value.due).toEqual(due);
  db.file.exec('DROP TRIGGER fail_log');
  expect((await reviewRepo.grade(due[0], 4, now)).value.reps).toBe(1);
});

test('all grades move a new card forward with distinct intervals', () => {
  const {
    createInitialState,
    scheduleReview,
    grades,
  } = require('../src/features/srs');
  const now = new Date('2026-12-12T08:00:00Z');
  const initial = createInitialState('sample', now);
  const times = grades.map(
    ({ rating }) => scheduleReview(initial, rating, now).due,
  );
  expect(initial.reps).toBe(0);
  expect(times[0]).toBeGreaterThan(now.getTime());
  expect(new Set(times).size).toBe(4);
  expect(times).toEqual([...times].sort((a, b) => a - b));
});
