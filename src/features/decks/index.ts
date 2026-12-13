import { reminders } from '../reminders/service';
import type { AppErrorCode } from '../../core';
import { advanced, storage } from '../../db';
import type { DeckTarget } from '../../db/repositories';
import type { DraftCard } from '../generation';

export const deckService = {
  async setExam(id: string, date: number | null) {
    const res = await advanced.setExam(id, date);
    if (res.ok) void reminders();
    return res;
  },
  create: storage.create,
  async add(deckId: string, front: string, back: string) {
    const result = await storage.saveGenerated({
      deckId,
      captureId: null,
      cards: [{ front, back, type: 'basic', source: 'manual' }],
    });
    if (result.ok && !result.value.length) return { ok: false, error: { code: 'CARD_TAKEN' } } as const;
    return result;
  },
  rename: storage.rename,
  async removeDeck(id: string) {
    const res = await storage.removeDeck(id);
    if (res.ok) void reminders();
    return res;
  },
  editCard: storage.editCard,
  removeCard: storage.removeCard,
  list: storage.list,
  open: storage.listByDeck,
  save(target: DeckTarget, cards: DraftCard[]) {
    return storage.saveGenerated({
      ...target,
      captureId: null,
      cards: cards.map(({ front, back, source }) => ({
        front: front.trim(),
        back: back.trim(),
        type: 'basic',
        source: source ?? 'rule',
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
      return 'That name is in use. Choose another name.';
    case 'INVALID_DECK_NAME':
      return 'Enter a deck name.';
    case 'CARD_NOT_FOUND':
      return 'This card has been removed.';
    case 'CARD_TAKEN':
      return 'This deck already has that card.';
    case 'INVALID_CARDS':
      return 'Fill in both sides of every card.';
    default:
      return 'Couldn’t access saved cards. Please try again.';
  }
}
