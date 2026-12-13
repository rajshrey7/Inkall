const { beforeEach, afterEach, jest: runner } = require('@jest/globals');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { DatabaseSync } =
  require('node:process').getBuiltinModule('node:sqlite');

let directory;
let file;
let storage;

// Run the production Drizzle queries on disk. Only bridge Expo's native calls.
runner.mock('expo', () => ({
  uuid: { v4: require('node:crypto').randomUUID },
}));
runner.mock('expo-sqlite', () => ({
  openDatabaseSync(name) {
    file = new DatabaseSync(join(directory, name));
    return {
      execSync: (statement) => file.exec(statement),
      getFirstSync: (query) => file.prepare(query).get(),
      closeSync: () => file.close(),
      withTransactionSync(operation) {
        file.exec('BEGIN');
        try {
          operation();
          file.exec('COMMIT');
        } catch (error) {
          file.exec('ROLLBACK');
          throw error;
        }
      },
      prepareSync(query) {
        const statement = file.prepare(query);
        return {
          executeSync: (params) => statement.run(...params),
          executeForRawResultSync(params) {
            statement.setReturnArrays(true);
            return { getAllSync: () => statement.all(...params) };
          },
        };
      },
    };
  },
}));

const batch = {
  captureId: null,
  cards: [
    { type: 'basic', source: 'rule', front: 'What is a stack?', back: 'LIFO' },
    { type: 'basic', source: 'rule', front: 'What is a queue?', back: 'FIFO' },
  ],
};

function restart() {
  if (file?.isOpen) file.close();
  runner.resetModules();
  storage = require('../src/db').storage;
}

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'inkall-'));
  restart();
});

afterEach(() => {
  if (file?.isOpen) file.close();
  rmSync(directory, { recursive: true, force: true });
});

module.exports = {
  batch,
  restart,
  get file() {
    return file;
  },
  get storage() {
    return storage;
  },
};

// Reconstruct a real pre-Phase 2 schema before testing upgrades.
module.exports.downgrade = () => file.exec(`
 DROP TABLE quiz_attempts; DROP TABLE quiz_questions; DROP TABLE quizzes;
 DROP TABLE jobs; DROP TABLE model_assets; DROP INDEX idx_reviews_date;
 ALTER TABLE decks DROP COLUMN exam_date; PRAGMA user_version=3;
`);
