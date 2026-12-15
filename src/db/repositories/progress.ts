import { eq, sql } from 'drizzle-orm';
import type { ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite';
import { dayKey } from '../../features/progress/calendar';
import { settings, studyDays, reviews } from '../schema';
import { run, StorageError } from './result';

const key = 'dailyGoal';
export function recordStudy(tx: Pick<ExpoSQLiteDatabase, 'insert'>, timestamp: number) {
  tx.insert(studyDays)
    .values({ day: dayKey(new Date(timestamp)), total: 1 })
    .onConflictDoUpdate({
      target: studyDays.day,
      set: { total: sql`${studyDays.total} + 1` },
    })
    .run();
}
export function createProgressRepository(getDb: () => ExpoSQLiteDatabase) {
  return {
    read: (analytics = false) =>
      run(() => {
        const db = getDb();
        const goal = Number(db.select().from(settings).where(eq(settings.key, key)).get()?.value ?? 10);
        const cutoff = new Date();
        cutoff.setDate(cutoff.getDate() - 28);
        const recent = analytics
          ? db
              .select({ rating: reviews.rating, at: reviews.reviewedAt })
              .from(reviews)
              .where(sql`${reviews.reviewedAt} >= ${+cutoff}`)
              .all()
          : undefined;
        return { ...(recent ? { recent } : {}), days: db.select().from(studyDays).all(), goal };
      }),
    setGoal: (goal: number) =>
      run(() => {
        if (!Number.isInteger(goal) || goal < 1 || goal > 999) throw new StorageError('INVALID_GOAL');
        const value = String(goal);
        getDb()
          .insert(settings)
          .values({ key, value })
          .onConflictDoUpdate({ target: settings.key, set: { value } })
          .run();
      }),
  };
}
