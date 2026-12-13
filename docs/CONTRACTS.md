# Module contracts

Services return the discriminated Result type from src/core. A successful result contains a value. A failed result contains a typed error code.

The deck and card repository contracts live in src/db/repositories. The SQLite implementation must save generated cards and initial review states in one transaction. An unknown deck returns DECK_NOT_FOUND. Capture IDs are nullable for notes entered by hand. Timestamps use epoch milliseconds.

The Today screen loads deck names and card counts from the device's inkall.db file. Migration 0002 adds learning_steps to existing version 1 rows. Fresh installs apply both migrations in one transaction.

Pass either deckId for an existing deck or deckName to create one in the same transaction as the flashcards. A duplicate name returns DECK_NAME_TAKEN. saveGenerated returns only newly inserted cards. Repeating a deck, card type, front and back leaves the original review state intact.

The review queue includes active cards due across all decks, ordered by due time. Each grade checks the original repetition count and saves the new FSRS state and review log together. REVIEW_STALE means the current card has changed or is no longer due. Reload the plan before trying again.

Migration 0003 backfills study_days from earlier reviews in the phone's current timezone. New grades increment the local calendar day in the same transaction as the review and schedule update. Deletion cascades card states and history but leaves anonymous daily totals intact. A streak can end yesterday until today finishes.

Reader in src/features/ocr accepts private cache files and stages Android content URIs in temporary cache files. Native calls return { text }, { pages } as a decimal string, or { error } with an OCR code. Never return raw exceptions or file paths. readPage receives a zero-based index, while the UI is one-based. Read embedded text on API 35+ when available. Otherwise render only the requested page and release it before recognition. Try bundled English OCR if the primary reader fails or returns no text. The picker releases image copies after processing and PDF copies on close. Draft text remains in memory until saved as cards.

LocalModel in src/features/models accepts text and an AbortSignal. The downloader alone contacts the pinned public model URL. Verify byte length and SHA-256 before installing the model and again before inference. Model answers must occur in the input after case and whitespace normalization. Review question accuracy manually. A cancelled request must never open a preview. Rule-based fallback is labeled and saved with source rule.

## Core boundaries

The public TypeScript signatures live in src/core/contracts.ts. OcrEngine reads an image or a selected page and counts pages. CardGenerator accepts notes, an optional local model and an abort signal and returns a Result containing editable drafts. Scheduler exposes scheduleReview and buildDailyPlan with an explicit clock input. DeckRepository, CardRepository and QuizGenerator keep their implementation-specific storage and generation details private. The runtime supplies UUIDs, epoch milliseconds and development-only logging of error codes.
