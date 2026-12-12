import { useEffect, useRef, useState } from 'react';
import { generate, type Batch } from '../generation/generate';
import { installed, installModel, removeModel } from './download';
import { runtime } from './runtime';

const messages = {
  DISK_FULL: 'Free at least 600 MB of space and retry.',
  MODEL_INTEGRITY: 'The download did not match the expected model. Try again.',
  DOWNLOAD_FAILED: 'Download failed. Check your connection and retry.',
  AI_LIMIT:
    'AI accepts up to 1,800 characters. Shorten your notes or use quick cards.',
  CARD_LIMIT: 'Split your notes into sections of up to 40 cards each.',
  INVALID_CARDS:
    'Try a full sentence or a term and definition separated by a colon.',
  CANCELLED: '',
};
export function useModel() {
  const [ready, setReady] = useState(installed);
  const [useAI, toggle] = useState(ready);
  const [percent, progress] = useState<number>();
  const [running, setRunning] = useState(false);
  const [error, warn] = useState('');
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);
  function report(code: string) {
    warn(
      code in messages
        ? messages[code as keyof typeof messages]
        : 'Could not access the model.',
    );
  }
  async function download() {
    if (active.current) return;
    const task = (active.current = new AbortController());
    warn('');
    progress(0);
    try {
      const result = await installModel(task.signal, progress);
      if (!result.ok) return report(result.error.code);
      setReady(true);
      toggle(true);
    } finally {
      active.current = null;
      progress(undefined);
    }
  }
  function remove() {
    if (active.current) return;
    if (!removeModel().ok) return report('storage');
    warn('');
    setReady(false);
    toggle(false);
  }
  async function preview(text: string, show: (batch: Batch) => void) {
    if (active.current) return;
    const task = (active.current = new AbortController());
    warn('');
    setRunning(true);
    try {
      const result = await generate(text, useAI ? runtime : null, task.signal);
      if (result.ok) show(result.value);
      else report(result.error.code);
    } finally {
      active.current = null;
      setRunning(false);
    }
  }
  return {
    ready,
    enabled: useAI,
    toggle,
    percent,
    running,
    error,
    clear: () => warn(''),
    preview,
    download,
    remove,
    cancel: () => active.current?.abort(),
    busy: running || percent !== undefined,
  };
}
