import {
  integer,
  real,
  sqliteTable,
  text,
  unique,
} from 'drizzle-orm/sqlite-core';

export const decks = sqliteTable('decks', {
  examDate: integer('exam_date'),
  id: text('id').primaryKey(),
  name: text('name').notNull().unique(),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
});

export const captures = sqliteTable('captures', {
  id: text('id').primaryKey(),
  deckId: text('deck_id')
    .notNull()
    .references(() => decks.id, { onDelete: 'cascade' }),
  imagePath: text('image_path').notNull(),
  ocrText: text('ocr_text'),
  editedText: text('edited_text'),
  ocrConfidence: real('ocr_confidence'),
  createdAt: integer('created_at').notNull(),
});

export const cards = sqliteTable(
  'cards',
  {
    id: text('id').primaryKey(),
    deckId: text('deck_id')
      .notNull()
      .references(() => decks.id, { onDelete: 'cascade' }),
    captureId: text('capture_id').references(() => captures.id, {
      onDelete: 'set null',
    }),
    type: text('type', { enum: ['basic', 'cloze'] }).notNull(),
    front: text('front').notNull(),
    back: text('back').notNull(),
    source: text('source', { enum: ['rule', 'llm', 'manual'] }).notNull(),
    suspended: integer('suspended').notNull().default(0),
    createdAt: integer('created_at').notNull(),
  },
  (table) => [unique().on(table.deckId, table.type, table.front, table.back)],
);

export const cardStates = sqliteTable('card_states', {
  cardId: text('card_id')
    .primaryKey()
    .references(() => cards.id, { onDelete: 'cascade' }),
  due: integer('due').notNull(),
  stability: real('stability').notNull().default(0),
  difficulty: real('difficulty').notNull().default(0),
  learningSteps: integer('learning_steps').notNull().default(0),
  elapsedDays: integer('elapsed_days').notNull().default(0),
  scheduledDays: integer('scheduled_days').notNull().default(0),
  reps: integer('reps').notNull().default(0),
  lapses: integer('lapses').notNull().default(0),
  state: integer('state').$type<0 | 1 | 2 | 3>().notNull().default(0),
  lastReview: integer('last_review'),
});

export const reviews = sqliteTable('reviews', {
  id: text('id').primaryKey(),
  cardId: text('card_id')
    .notNull()
    .references(() => cards.id, { onDelete: 'cascade' }),
  rating: integer('rating').notNull(),
  reviewedAt: integer('reviewed_at').notNull(),
  durationMs: integer('duration_ms'),
  prevState: text('prev_state'),
  nextState: text('next_state'),
});

export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
});

export const studyDays = sqliteTable('study_days', {
  day: text('day').primaryKey(),
  total: integer('total').notNull(),
});

export const quizzes = sqliteTable('quizzes', {
  id: text('id').primaryKey(),
  deckId: text('deck_id')
    .notNull()
    .references(() => decks.id, { onDelete: 'cascade' }),
  createdAt: integer('created_at').notNull(),
});
export const questions = sqliteTable('quiz_questions', {
  id: text('id').primaryKey(),
  quizId: text('quiz_id')
    .notNull()
    .references(() => quizzes.id, { onDelete: 'cascade' }),
  cardId: text('card_id').references(() => cards.id, { onDelete: 'set null' }),
  kind: text('kind', { enum: ['mcq', 'tf', 'fill'] }).notNull(),
  prompt: text('prompt').notNull(),
  optionsJson: text('options_json'),
  answer: text('answer').notNull(),
  explanation: text('explanation'),
});
export const attempts = sqliteTable('quiz_attempts', {
  id: text('id').primaryKey(),
  quizId: text('quiz_id')
    .notNull()
    .references(() => quizzes.id, { onDelete: 'cascade' }),
  score: real('score').notNull(),
  takenAt: integer('taken_at').notNull(),
  answersJson: text('answers_json').notNull(),
  applied: integer('applied').notNull().default(0),
});
export const modelAssets = sqliteTable('model_assets', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  url: text('url').notNull(),
  sha256: text('sha256').notNull(),
  sizeBytes: integer('size_bytes').notNull(),
  localPath: text('local_path'),
  status: text('status').notNull(),
  bytesDownloaded: integer('bytes_downloaded').notNull().default(0),
  updatedAt: integer('updated_at').notNull(),
});
export const jobs = sqliteTable('jobs', {
  id: text('id').primaryKey(),
  kind: text('kind').notNull(),
  payloadJson: text('payload_json').notNull(),
  status: text('status').notNull(),
  error: text('error'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
});
