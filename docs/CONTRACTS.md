# Module contracts

Services return the discriminated Result type from src/core. A successful result contains a value. A failed result contains a typed error code.

The deck and card repository contracts live in src/db/repositories. The SQLite implementation must save generated cards and initial review states in one transaction. An unknown deck returns DECK_NOT_FOUND. Capture IDs are nullable for notes entered by hand. Timestamps use epoch milliseconds.

The Today screen loads deck names and card counts from the device's inkall.db file. Migration 0002 adds learning_steps to existing version 1 rows. Fresh installs apply both migrations in one transaction.

Pass either deckId for an existing deck or deckName to create one in the same transaction as the flashcards. A duplicate name returns DECK_NAME_TAKEN. saveGenerated returns only newly inserted cards. Repeating a deck, card type, front and back leaves the original review state intact.

The review queue includes active cards due across all decks, ordered by due time. Each grade checks the original repetition count and saves the new FSRS state and review log together. REVIEW_STALE means the current card has changed or is no longer due. Reload the plan before trying again.
