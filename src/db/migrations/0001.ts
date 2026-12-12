// Executed together inside the initial schema transaction.
export const initialSchema = [
  `CREATE TABLE decks (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL COLLATE NOCASE UNIQUE CHECK(length(trim(name)) > 0),
    created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
  )`,
  `CREATE TABLE captures (
    id TEXT PRIMARY KEY NOT NULL,
    deck_id TEXT NOT NULL REFERENCES decks(id) ON DELETE CASCADE,
    image_path TEXT NOT NULL, ocr_text TEXT, edited_text TEXT,
    ocr_confidence REAL, created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE cards (
    id TEXT PRIMARY KEY NOT NULL,
    deck_id TEXT NOT NULL REFERENCES decks(id) ON DELETE CASCADE,
    capture_id TEXT REFERENCES captures(id) ON DELETE SET NULL,
    type TEXT NOT NULL CHECK(type IN ('basic','cloze')),
    front TEXT NOT NULL, back TEXT NOT NULL,
    source TEXT NOT NULL CHECK(source IN ('rule','llm','manual')),
    suspended INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL,
    UNIQUE(deck_id, type, front, back)
  )`,
  `CREATE TABLE card_states (
    card_id TEXT PRIMARY KEY NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
    due INTEGER NOT NULL, stability REAL NOT NULL DEFAULT 0,
    difficulty REAL NOT NULL DEFAULT 0, elapsed_days INTEGER NOT NULL DEFAULT 0,
    scheduled_days INTEGER NOT NULL DEFAULT 0, reps INTEGER NOT NULL DEFAULT 0,
    lapses INTEGER NOT NULL DEFAULT 0, state INTEGER NOT NULL DEFAULT 0,
    last_review INTEGER
  )`,
  'CREATE INDEX idx_card_states_due ON card_states(due)',
  `CREATE TABLE reviews (
    id TEXT PRIMARY KEY NOT NULL,
    card_id TEXT NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
    rating INTEGER NOT NULL, reviewed_at INTEGER NOT NULL,
    duration_ms INTEGER, prev_state TEXT, next_state TEXT
  )`,
  'CREATE TABLE settings (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL)',
];
