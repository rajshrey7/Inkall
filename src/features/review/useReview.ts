import { useEffect, useReducer, useRef, useState } from 'react';
import { AppState } from 'react-native';
import type { DeckSummary } from '../../db/repositories';
import type { ReviewCard } from '../../db/repositories/review';
import { storageMessage } from '../decks';
import type { Grade } from '../srs';
import { reviewService } from './index';

interface Plan {
  due: ReviewCard[];
  nextDue: number | null;
}

export function useReviewPlan(decks: DeckSummary[]) {
  const [plan, setPlan] = useState<Plan | null>(null);
  const [error, setError] = useState('');
  const [revision, refresh] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    void reviewService.queue().then((result) => {
      if (!active) return;
      if (!result.ok) {
        setError(storageMessage(result.error.code));
        return;
      }
      setError('');
      setPlan(result.value);
      const { nextDue } = result.value;
      if (nextDue !== null) {
        timer = setTimeout(
          refresh,
          Math.min(2147483647, Math.max(1, nextDue - Date.now())),
        );
      }
    });
    return () => {
      active = false;
      subscription.remove();
      clearTimeout(timer);
    };
  }, [decks, revision]);
  return { plan, error, refresh };
}

export function useReviewSession(queue: ReviewCard[]) {
  const [index, setIndex] = useState(0);
  const [revealed, reveal] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);
  const card = queue[index];
  async function grade(rating: Grade) {
    if (!card || !revealed || busy.current) return;
    busy.current = true;
    setSaving(true);
    const result = await reviewService.grade(card, rating);
    busy.current = false;
    setSaving(false);
    if (!result.ok) {
      setError(
        result.error.code === 'REVIEW_STALE'
          ? 'This card changed. Close the session and reopen your plan.'
          : storageMessage(result.error.code),
      );
      return;
    }
    setError('');
    reveal(false);
    setIndex(index + 1);
  }
  return {
    card,
    index,
    revealed,
    show: () => reveal(true),
    grade,
    error,
    saving,
  };
}
