import type { Result } from '../../core';
import type { DraftCard } from '../../features/generation';

export interface Deck {
  examDate: number | null;
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
}

export interface StoredCard extends Omit<DraftCard, 'source'> {
  suspended?: number;
  id: string;
  deckId: string;
  captureId: string | null;
  type: 'basic' | 'cloze';
  source: 'rule' | 'llm' | 'manual';
}

export interface DeckSummary extends Deck {
  cardCount: number;
}

export type DeckTarget = { deckId: string } | { deckName: string };

export type GeneratedBatch = DeckTarget & {
  captureId: string | null;
  cards: readonly (Omit<DraftCard, 'source'> & {
    type: StoredCard['type'];
    source: StoredCard['source'];
  })[];
};

export interface DeckRepository {
  rename(id: string, name: string): Promise<Result<void>>;
  removeDeck(id: string): Promise<Result<void>>;
  create(name: string): Promise<Result<Deck>>;
  list(): Promise<Result<DeckSummary[]>>;
}

export interface CardRepository {
  editCard(id: string, draft: DraftCard): Promise<Result<void>>;
  removeCard(id: string): Promise<Result<void>>;
  listByDeck(deckId: string): Promise<Result<StoredCard[]>>;
  /** Save the batch and its initial review states in one transaction. */
  saveGenerated(input: GeneratedBatch): Promise<Result<StoredCard[]>>;
}
