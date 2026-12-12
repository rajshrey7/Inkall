import { drizzle, type ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite';
import { uuid } from 'expo';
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
      const version = file.getFirstSync<{ user_version: number }>(
        'PRAGMA user_version',
      )?.user_version;
      if (version === 2) return;
      if (version !== 0 && version !== 1)
        throw new Error('Unsupported database version');
      if (version === 0) {
        for (const statement of initialSchema) file.execSync(statement);
      }
      file.execSync(addLearningSteps);
      file.execSync('PRAGMA user_version = 2');
    });
    connection = drizzle(file);
    return connection;
  } catch (error) {
    file.closeSync();
    throw error;
  }
}

export const reviewRepo = createReviewRepository(getDatabase, uuid.v4);
export const storage = createRepositories(getDatabase, uuid.v4);
