import { useState, useRef, useEffect } from 'react';
import type { StoredCard } from '../../db/repositories';
import { storageMessage } from '../decks';
import { type Question, type score } from './generator';
import { quizService } from './service';
type Summary = ReturnType<typeof score> & { attemptId: string };
export function useQuiz(deckId: string, cards: StoredCard[], refresh: () => void) {
  const [items, set] = useState<Question[]>([]);
  const [answers, update] = useState<string[]>([]);
  const [summary, finish] = useState<Summary>();
  const [applied, mark] = useState(false);
  const [error, warn] = useState('');
  const [busy, wait] = useState(false);
  const lock = useRef(false);
  function begin(questions: Question[]) {
    warn('');
    set(questions);
    update([]);
    finish(undefined);
    mark(false);
  }
  const { start, cancel } = useStart(cards, warn, wait, begin);
  async function answer(text: string) {
    if (lock.current || summary || !text.trim()) return;
    const next = [...answers, text.trim()];
    if (next.length < items.length) return update(next);
    lock.current = true;
    wait(true);
    const res = await quizService.finish(deckId, items, next);
    lock.current = false;
    wait(false);
    if (!res.ok) return warn(storageMessage(res.error.code));
    warn('');
    update(next);
    finish(res.value);
  }
  const apply = useApply(summary, mark, warn, refresh);
  function close() {
    cancel();
    wait(false);
    set([]);
    warn('');
  }
  return { begin, items, answers, summary, applied, error, busy, start, answer, apply, close };
}
function useApply(
  summary: Summary | undefined,
  mark: (v: boolean) => void,
  warn: (v: string) => void,
  refresh: () => void,
) {
  const lock = useRef(false);
  return async () => {
    if (lock.current || !summary) return;
    lock.current = true;
    const result = await quizService.retryMissed(summary.attemptId);
    lock.current = false;
    if (!result.ok)
      return warn(
        result.error.code === 'REVIEW_STALE'
          ? 'These cards have changed. Start a new quiz.'
          : storageMessage(result.error.code),
      );
    mark(true);
    warn('');
    refresh();
  };
}

function useStart(
  cards: StoredCard[],
  warn: (message: string) => void,
  wait: (busy: boolean) => void,
  ready: (items: Question[]) => void,
) {
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  const start = async () => {
    controller.current?.abort();
    const task = (controller.current = new AbortController());
    warn('');
    wait(true);
    const result = await quizService.start(cards, task.signal);
    if (task.signal.aborted) return;
    wait(false);
    if (!result.ok)
      return warn(
        'Use active cards with distinct questions and clear answers. Check for conflicting or repeated cards.',
      );
    ready(result.value);
  };
  return { start, cancel: () => controller.current?.abort() };
}
