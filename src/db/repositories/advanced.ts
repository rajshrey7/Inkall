import { eq } from 'drizzle-orm';
import type { ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite';
import {
  decks,
  jobs,
  modelAssets,
  settings,
  attempts,
  quizzes,
} from '../schema';
import { run, StorageError } from './result';

export function createAdvancedRepository(db: () => ExpoSQLiteDatabase) {
  return {
    setExam: (id: string, examDate: number | null) =>
      run(() => {
        if (
          !db()
            .update(decks)
            .set({ examDate, updatedAt: Date.now() })
            .where(eq(decks.id, id))
            .run().changes
        )
          throw new StorageError('DECK_NOT_FOUND');
      }),
    readSetting: (key: string) =>
      run(
        () =>
          db().select().from(settings).where(eq(settings.key, key)).get()
            ?.value,
      ),
    writeSetting: (key: string, value: string) =>
      run(() => {
        db()
          .insert(settings)
          .values({ key, value })
          .onConflictDoUpdate({ target: settings.key, set: { value } })
          .run();
      }),
    putAsset: (asset: typeof modelAssets.$inferInsert) =>
      run(() => {
        db()
          .insert(modelAssets)
          .values(asset)
          .onConflictDoUpdate({ target: modelAssets.id, set: asset })
          .run();
      }),
    putJob: (job: typeof jobs.$inferInsert) =>
      run(() => {
        db()
          .insert(jobs)
          .values(job)
          .onConflictDoUpdate({ target: jobs.id, set: job })
          .run();
      }),
    quizHistory: (deckId: string) =>
      run(() =>
        db()
          .select({ score: attempts.score, takenAt: attempts.takenAt })
          .from(attempts)
          .innerJoin(quizzes, eq(quizzes.id, attempts.quizId))
          .where(eq(quizzes.deckId, deckId))
          .all(),
      ),
  };
}
