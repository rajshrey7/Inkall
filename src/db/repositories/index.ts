import type { Result } from '../../core';
import type { DraftCard } from '../../features/generation';

export interface Deck {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
}

export interface StoredCard extends DraftCard {
  id: string;
  deckId: string;
  captureId: string | null;
  type: 'basic' | 'cloze';
  source: 'rule' | 'llm' | 'manual';
}

export interface DeckRepository {
  create(name: string): Promise<Result<Deck>>;
  list(): Promise<Result<Deck[]>>;
}

export interface CardRepository {
  listByDeck(deckId: string): Promise<Result<StoredCard[]>>;
  /** Save the batch and its initial review states in one transaction. */
  saveGenerated(input: {
    deckId: string;
    captureId: string | null;
    cards: readonly (DraftCard & {
      type: StoredCard['type'];
      source: 'rule' | 'llm';
    })[];
  }): Promise<Result<StoredCard[]>>;
}
