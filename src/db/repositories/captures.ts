import { and, eq } from 'drizzle-orm';
import type { ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite';
import { captures } from '../schema';
import { run, StorageError } from './result';

type Capture = typeof captures.$inferSelect;
// Metadata only. The picker owns temporary files and never archives an original.
export function createCaptureRepository(db: () => ExpoSQLiteDatabase, nextId: () => string) {
  return {
    create: (data: Omit<Capture, 'id' | 'createdAt'>) =>
      run(() => {
        const item = { ...data, id: nextId(), createdAt: Date.now() };
        db().insert(captures).values(item).run();
        return item;
      }),
    list: (deckId: string) =>
      run(() => db().select().from(captures).where(eq(captures.deckId, deckId)).all()),
    edit: (id: string, deckId: string, editedText: string) =>
      run(() => {
        const changed = db()
          .update(captures)
          .set({ editedText })
          .where(and(eq(captures.id, id), eq(captures.deckId, deckId)))
          .run();
        if (!changed.changes) throw new StorageError('CAPTURE_NOT_FOUND');
      }),
    remove: (id: string, deckId: string) =>
      run(() => {
        const changed = db()
          .delete(captures)
          .where(and(eq(captures.id, id), eq(captures.deckId, deckId)))
          .run();
        if (!changed.changes) throw new StorageError('CAPTURE_NOT_FOUND');
      }),
  };
}
