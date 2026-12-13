import { createCaptureRepository } from './repositories/captures';
import { createBackupRepo } from './repositories/backup';
import { createQuizRepo } from './repositories/quiz';
import { advancedSchema } from './migrations/0004';
import { createAdvancedRepository } from './repositories/advanced';
import { studyDaysMigration } from './migrations/0003';
import { createProgressRepository } from './repositories/progress';
import { drizzle, type ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite';
import { newId } from '../core/runtime';
import { openDatabaseSync } from 'expo-sqlite';
import { addLearningSteps } from './migrations/0002';
import { createReviewRepository } from './repositories/review';
import { initialSchema } from './migrations/0001';
import { createRepositories } from './repositories/sqlite';

let connection: ExpoSQLiteDatabase | undefined;

function getDatabase(): ExpoSQLiteDatabase {
  if (connection) return connection;
  const file = openDatabaseSync('inkall.db');
  try {
    file.execSync('PRAGMA foreign_keys = ON');
    file.withTransactionSync(() => {
      const version = file.getFirstSync<{ user_version: number }>('PRAGMA user_version')?.user_version;
      if (version === 4) return;
      if (version !== 0 && version !== 1 && version !== 2 && version !== 3)
        throw new Error('Unsupported database version');
      if (version === 0) {
        for (const statement of initialSchema) file.execSync(statement);
      }
      if (version < 2) file.execSync(addLearningSteps);
      if (version < 3) file.execSync(studyDaysMigration);
      file.execSync(advancedSchema);
      file.execSync('PRAGMA user_version = 4');
    });
    connection = drizzle(file);
    return connection;
  } catch (error) {
    file.closeSync();
    throw error;
  }
}

export const reviewRepo = createReviewRepository(getDatabase, newId);
export const storage = createRepositories(getDatabase, newId);

export const progressRepo = createProgressRepository(getDatabase);
export const advanced = createAdvancedRepository(getDatabase);
export const quizRepo = createQuizRepo(getDatabase, newId);
export const backupRepo = createBackupRepo(getDatabase, newId);
export const captureRepo = createCaptureRepository(getDatabase, newId);
