# Module contracts

Services return the discriminated Result type from src/core. A successful result contains a value. A failed result contains a typed error code.

The deck and card repository contracts live in src/db/repositories. The SQLite implementation must save generated cards and initial review states in one transaction. An unknown deck returns DECK_NOT_FOUND. Capture IDs are nullable for notes entered by hand. Timestamps use epoch milliseconds.

The Today screen loads deck names and card counts from the device's inkall.db file. The first open applies migration 0001 and sets SQLite user_version to 1. Later opens preserve the saved rows.

Pass either deckId for an existing deck or deckName to create one in the same transaction as the flashcards. A duplicate name returns DECK_NAME_TAKEN. saveGenerated returns only newly inserted cards. Repeating a deck, card type, front and back leaves the original review state intact.
