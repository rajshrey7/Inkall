import { eq, sql } from 'drizzle-orm';
import type { ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite';
import { dayKey } from '../../features/progress/calendar';
import { settings, studyDays } from '../schema';
import { run, StorageError } from './result';

const key = 'dailyGoal';
export function recordStudy(
  tx: Pick<ExpoSQLiteDatabase, 'insert'>,
  timestamp: number,
) {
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
    read: () =>
      run(() => {
        const db = getDb();
        const goal = Number(
          db.select().from(settings).where(eq(settings.key, key)).get()
            ?.value ?? 10,
        );
        return { days: db.select().from(studyDays).all(), goal };
      }),
    setGoal: (goal: number) =>
      run(() => {
        if (!Number.isInteger(goal) || goal < 1 || goal > 999)
          throw new StorageError('INVALID_GOAL');
        const value = String(goal);
        getDb()
          .insert(settings)
          .values({ key, value })
          .onConflictDoUpdate({ target: settings.key, set: { value } })
          .run();
      }),
  };
}
