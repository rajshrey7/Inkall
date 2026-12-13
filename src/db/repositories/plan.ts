import { eq, sql, gte, and, lt } from 'drizzle-orm';
import type { ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite';
import { buildDailyPlan, localStart, day } from '../../features/srs/planner';
import { cards, cardStates, decks, reviews, settings } from '../schema';
type Db = Pick<ExpoSQLiteDatabase, 'select'>;

function readStates(db: Db) {
  return db
    .select({ state: cardStates, deckId: cards.deckId })
    .from(cardStates)
    .innerJoin(cards, eq(cards.id, cardStates.cardId))
    .where(eq(cards.suspended, 0))
    .orderBy(cardStates.due, sql`cards.rowid`)
    .all();
}
function introducedToday(db: Db, now: Date) {
  const rows = db
    .select({ deck: cards.deckId, total: sql<number>`count(distinct ${reviews.cardId})` })
    .from(reviews)
    .innerJoin(cards, eq(cards.id, reviews.cardId))
    .where(
      and(
        gte(reviews.reviewedAt, localStart(now)),
        lt(reviews.reviewedAt, localStart(now, 1)),
        sql`json_extract(${reviews.prevState}, '$.reps') = 0`,
      ),
    )
    .groupBy(cards.deckId)
    .all();
  return new Map(rows.map((r) => [r.deck, r.total]));
}
export function readPlans(db: Db, now: Date) {
  const introduced = introducedToday(db, now);
  const limit = Number(db.select().from(settings).where(eq(settings.key, 'examLimit')).get()?.value ?? 50);
  const states = readStates(db);
  const groups = new Map<string, (typeof states)[number]['state'][]>();
  for (const { state, deckId } of states) {
    if (!groups.has(deckId)) groups.set(deckId, []);
    groups.get(deckId)?.push(state);
  }
  const plans = db
    .select()
    .from(decks)
    .all()
    .map((deck) => {
      const rows = groups.get(deck.id) ?? [];
      const examDate = deck.examDate && deck.examDate > +now ? new Date(deck.examDate) : undefined;
      const plan = buildDailyPlan(rows, now, { examDate, limit, introduced: introduced.get(deck.id) });
      return { deck, examDate, total: rows.length, ...plan };
    })
    .sort((a, b) => (a.examDate?.getTime() ?? Infinity) - (b.examDate?.getTime() ?? Infinity));
  const selected = new Set(plans.flatMap((p) => p.queue));
  const ordered = plans.filter((p) => p.examDate).flatMap((p) => p.queue);
  const examCards = new Set(ordered);
  const regular = states
    .filter(({ state: s }) => selected.has(s.cardId) && !examCards.has(s.cardId))
    .map((r) => r.state.cardId);
  const future = states.find(({ state: s }) => s.due > +now)?.state.due ?? Infinity;
  const events = plans
    .flatMap((p) => (p.examDate ? [+p.examDate - 2 * day, +p.examDate] : []))
    .filter((t) => t > +now);
  const rollover = states.some(({ state: s }) => s.due <= +now && !selected.has(s.cardId))
    ? localStart(now, 1)
    : Infinity;
  const next = Math.min(future, rollover, ...events);
  return { plans, limit, ids: [...ordered, ...regular], nextDue: Number.isFinite(next) ? next : null };
}
