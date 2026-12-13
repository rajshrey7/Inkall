export const advancedSchema = `
ALTER TABLE decks ADD COLUMN exam_date INTEGER;
CREATE TABLE quizzes (
 id TEXT PRIMARY KEY NOT NULL, deck_id TEXT NOT NULL REFERENCES decks(id) ON DELETE CASCADE,
 created_at INTEGER NOT NULL
);
CREATE TABLE quiz_questions (
 id TEXT PRIMARY KEY NOT NULL, quiz_id TEXT NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
 card_id TEXT REFERENCES cards(id) ON DELETE SET NULL,
 kind TEXT NOT NULL CHECK(kind IN ('mcq','tf','fill')),
 prompt TEXT NOT NULL, options_json TEXT, answer TEXT NOT NULL, explanation TEXT
);
CREATE TABLE quiz_attempts (
 id TEXT PRIMARY KEY NOT NULL, quiz_id TEXT NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
 score REAL NOT NULL CHECK(score BETWEEN 0 AND 1), taken_at INTEGER NOT NULL,
 answers_json TEXT NOT NULL, applied INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE model_assets (
 id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, url TEXT NOT NULL, sha256 TEXT NOT NULL,
 size_bytes INTEGER NOT NULL, local_path TEXT, status TEXT NOT NULL,
 bytes_downloaded INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL
);
CREATE TABLE jobs (
 id TEXT PRIMARY KEY NOT NULL, kind TEXT NOT NULL, payload_json TEXT NOT NULL,
 status TEXT NOT NULL, error TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);
CREATE INDEX idx_reviews_date ON reviews(reviewed_at,card_id);
CREATE INDEX idx_questions_quiz ON quiz_questions(quiz_id);
CREATE INDEX idx_attempts_quiz ON quiz_attempts(quiz_id);
`;
