import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Result } from '../../core';
import type { DeckTarget } from '../../db/repositories';
import type { DraftCard } from '../generation';
import { deckService, storageMessage } from './index';

function useLocalList<T>(read: () => Promise<Result<T[]>>) {
  const [result, setResult] = useState<Result<T[]> | null>(null);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    void read().then((value) => {
      if (active) setResult(value);
    });
    return () => {
      active = false;
    };
  }, [read, revision]);
  return {
    items: result?.ok ? result.value : null,
    error: result && !result.ok ? storageMessage(result.error.code) : '',
    refresh: useCallback(() => setRevision((value) => value + 1), []),
  };
}

export function useDecks() {
  const list = useLocalList(deckService.list);
  const { refresh } = list;
  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );
  return list;
}

export function useDeckCards(deckId: string) {
  return useLocalList(useCallback(() => deckService.open(deckId), [deckId]));
}

export function useSaveCards(onSaved: (message: string) => void) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const busy = useRef(false);

  async function save(target: DeckTarget, name: string, cards: DraftCard[]) {
    if (busy.current) return;
    busy.current = true;
    setSaving(true);
    const result = await deckService.save(target, cards);
    busy.current = false;
    setSaving(false);
    if (!result.ok) {
      setError(storageMessage(result.error.code));
      return;
    }
    const added = result.value.length;
    const skipped = cards.length - added;
    const saved = `Saved ${added} ${added === 1 ? 'card' : 'cards'} to ${name}.`;
    const duplicates = skipped
      ? ` Skipped ${skipped} already in this deck.`
      : '';
    onSaved(added ? saved + duplicates : `These cards are already in ${name}.`);
  }

  return { saving, error, save, clearError: () => setError('') };
}

export function useMutation(refresh: () => void) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  async function perform<T>(
    action: () => Promise<Result<T>>,
    done?: () => void,
  ) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    const result = await action();
    lock.current = false;
    setBusy(false);
    if (!result.ok) return setError(storageMessage(result.error.code));
    setError('');
    refresh();
    done?.();
  }
  return { error, busy, perform, clear: () => setError('') };
}
