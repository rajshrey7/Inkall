const { test, expect } = require('@jest/globals');
const db = require('../test/database');
const { buildDailyPlan, day, scorePriority } = require('../src/features/srs/planner');
const { createInitialState, scheduleReview } = require('../src/features/srs');
const now = new Date(2026, 4, 4, 10);
const after = (n) => new Date(+now + n * day);
const fresh = createInitialState('a', now);
const weak = {
  ...fresh,
  cardId: 'b',
  state: 2,
  reps: 4,
  stability: 1,
  lastReview: +after(-10),
  difficulty: 7,
};
test('priority rises toward the exam and the last 48 hours exclude new and strong cards', () => {
  expect(scorePriority(weak, now, after(4))).toBeGreaterThan(scorePriority(weak, now, after(55)));
  const strong = { ...weak, cardId: 'c', stability: 200 };
  expect(buildDailyPlan([strong, fresh, weak], now, { examDate: after(2) }).queue).toEqual(['b']);
  expect(buildDailyPlan([fresh], now, { examDate: after(-1) }).queue).toEqual(['a']);
});
test('exam cutoff moves long intervals forward without scheduling in the past', () => {
  expect(scheduleReview(fresh, 4, now, { examDate: after(3) }).due).toBe(+after(2));
  expect(scheduleReview(fresh, 4, now, { examDate: after(0.5) }).due).toBeGreaterThan(+now);
});
test('new-card and exam limits apply across repeated sessions', () => {
  const many = Array.from({ length: 120 }, (_, i) => ({ ...fresh, cardId: String(i) }));
  expect(buildDailyPlan(many, now, { introduced: 8 }).queue).toHaveLength(2);
  expect(buildDailyPlan(many, now, { examDate: after(4), limit: 20 }).queue).toHaveLength(20);
});
test('high risk future cards can be reviewed early once, without creating immediate loops', async () => {
  const { reviewRepo, advanced } = require('../src/db');
  const card = (await db.storage.saveGenerated({ ...db.batch, deckName: 'Risk' })).value[0];
  await advanced.setExam(card.deckId, +after(2));
  db.file
    .prepare(
      'update card_states set state=2,reps=4,stability=1,difficulty=7,last_review=?,due=? where card_id=?',
    )
    .run(+after(-10), +after(5), card.id);
  const queue = (await reviewRepo.queue(+now)).value.due;
  expect(queue).toHaveLength(1);
  expect((await reviewRepo.grade(queue[0], 3, +now)).ok).toBe(true);
  expect((await reviewRepo.queue(+now)).value.due).toHaveLength(0);
});
test('screen and queue use identical results after changing the exam budget', async () => {
  const { reviewRepo, advanced } = require('../src/db');
  const cards = Array.from({ length: 80 }, (_, i) => ({ ...db.batch.cards[0], front: String(i) }));
  const id = (await db.storage.saveGenerated({ deckName: 'Large', cards, captureId: null })).value[0].deckId;
  const t = Date.now();
  await advanced.setExam(id, t + 4 * day);
  await advanced.writeSetting('examLimit', '10');
  const plan = (await reviewRepo.plans(t)).value;
  expect(plan.plans[0].stats.budget).toBe(10);
  expect(plan.plans[0].queue).toEqual((await reviewRepo.queue(t)).value.due.map((c) => c.id));
});
