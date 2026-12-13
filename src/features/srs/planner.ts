import type { CardState } from './index';
export const day = 86400000;
type Options = { examDate?: Date; limit?: number; newLimit?: number; introduced?: number };
export function localStart(now: Date, offset = 0) {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset).getTime();
}
export function recall(state: CardState, at: number) {
  if (state.lastReview === null || state.stability <= 0) return 0;
  const elapsed = Math.max(0, at - state.lastReview) / day;
  return 1 / (1 + elapsed / (9 * state.stability));
}
export function scorePriority(state: CardState, now: Date, examDate?: Date) {
  if (!state.reps) return 0.4;
  const urgency = Math.max(0, Math.min(3, (+now - state.due) / day / Math.max(1, state.scheduledDays)));
  const difficulty = Math.max(0, Math.min(1, (state.difficulty - 1) / 9));
  const base = 0.5 * (1 - recall(state, +now)) + 0.3 * urgency + 0.2 * difficulty;
  if (!examDate || examDate <= now) return base;
  const days = Math.ceil((+examDate - +now) / day);
  return base + (3 - 2 * Math.min(days / 60, 1)) * (1 - recall(state, +examDate));
}

function regular(states: CardState[], now: Date, opts: Options) {
  let remaining = (opts.newLimit ?? 10) - (opts.introduced ?? 0);
  const queue = states
    .filter((s) => s.due <= +now)
    .sort((a, b) => a.due - b.due)
    .filter((s) => s.reps > 0 || remaining-- > 0)
    .map((s) => s.cardId);
  return { queue, stats: { budget: queue.length, weak: 0, projected: null, final: false, days: null } };
}

export function earlyEligible(s: CardState, now: Date, exam: number | null) {
  if (!exam || exam <= +now || !s.reps || (s.lastReview ?? 0) >= localStart(now)) return false;
  return 1 - recall(s, exam) > (exam - +now <= 2 * day ? 0.2 : 0.4);
}
export function buildDailyPlan(states: CardState[], now: Date, opts: Options = {}) {
  const exam = opts.examDate;
  if (!exam || exam <= now) return regular(states, now, opts);
  const days = Math.ceil((+exam - +now) / day);
  const final = days <= 2;
  const midnight = localStart(now);
  const rows = states.map((s) => ({ s, risk: 1 - recall(s, +exam), priority: scorePriority(s, now, exam) }));
  const studied = rows.filter(({ s }) => s.reps > 0);
  const weak = studied.filter((r) => r.risk > 0.4).length;
  const due = studied.filter((r) => r.s.due <= +now).length;
  const fresh = rows.length - studied.length;
  const done = studied.filter(({ s }) => (s.lastReview ?? 0) >= midnight).length;
  const projected = studied.length ? studied.reduce((v, r) => v + (1 - r.risk), 0) / studied.length : null;
  const limit = Math.max(10, opts.limit ?? 50);
  const candidates = rows.filter(({ s, risk }) => {
    if (final && (!s.reps || risk <= 0.2)) return false;
    if (s.due <= +now) return true;
    return earlyEligible(s, now, +exam);
  });
  candidates.sort((a, b) => (final ? b.risk - a.risk : b.priority - a.priority || a.s.due - b.s.due));
  const budget = final ? candidates.length : Math.min(limit, Math.ceil((due + weak + fresh + done) / days));
  const remaining = final ? budget : Math.max(0, budget - done);
  const queue = candidates
    .filter(({ s }, i) => i < remaining || ((s.state === 1 || s.state === 3) && s.due <= +now))
    .map((r) => r.s.cardId);
  return { queue, stats: { budget, weak, projected, final, days } };
}
