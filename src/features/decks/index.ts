import type { AppErrorCode } from '../../core';
import { storage } from '../../db';
import type { DeckTarget } from '../../db/repositories';
import type { DraftCard } from '../generation';

export const deckService = {
  list: storage.list,
  open: storage.listByDeck,
  save(target: DeckTarget, cards: DraftCard[]) {
    return storage.saveGenerated({
      ...target,
      captureId: null,
      cards: cards.map(({ front, back }) => ({
        front,
        back,
        type: 'basic',
        source: 'rule',
      })),
    });
  },
};

export function storageMessage(code: AppErrorCode): string {
  switch (code) {
    case 'DISK_FULL':
      return 'Free some space on your device and try again.';
    case 'DECK_NOT_FOUND':
      return 'Choose another deck or create a new one.';
    case 'DECK_NAME_TAKEN':
      return 'That deck already exists. Select it above or enter a new name.';
    case 'INVALID_DECK_NAME':
      return 'Enter a deck name.';
    case 'INVALID_CARDS':
      return 'Check your notes and preview the cards again.';
    default:
      return 'Couldn’t access saved cards. Please try again.';
  }
}
