# Module contracts

Services return the discriminated Result type from src/core. A successful result contains a value. A failed result contains a typed error code.

The deck and card repository contracts live in src/db/repositories. The SQLite implementation must save generated cards and initial review states in one transaction. An unknown deck returns DECK_NOT_FOUND. Capture IDs are nullable for notes entered by hand. Timestamps use epoch milliseconds.

The note preview currently keeps draft cards in memory. The SQLite adapter and the save action are subsequent tasks.
