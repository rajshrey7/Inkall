import { useEffect, useRef, useState } from 'react';
import { generate, type Batch } from '../generation/generate';
import { installed, installModel, removeModel } from './download';
import { runtime } from './runtime';

const messages = {
  DISK_FULL: 'Free at least 600 MB of space and retry.',
  MODEL_INTEGRITY: 'The download did not match the expected model. Try again.',
  DOWNLOAD_FAILED: 'Download failed. Check your connection and retry.',
  AI_LIMIT: 'AI accepts up to 1,800 characters. Shorten your notes or use quick cards.',
  CARD_LIMIT: 'Split your notes into sections of up to 40 cards each.',
  INVALID_CARDS: 'No clear fact found. Check the scan or write a full fact such as “Leaves absorb carbon dioxide.”',
  CANCELLED: '',
};
function useModelTask() {
  const [error, warn] = useState('');
  const [busy, setBusy] = useState(false);
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);
  function report(code: string) {
    warn(code in messages ? messages[code as keyof typeof messages] : 'Could not access the model.');
  }
  async function run(work: (signal: AbortSignal) => Promise<void>) {
    if (active.current) return;
    const task = (active.current = new AbortController());
    warn('');
    setBusy(true);
    try {
      await work(task.signal);
    } catch {
      report('storage');
    } finally {
      active.current = null;
      setBusy(false);
    }
  }
  return { error, busy, run, report, clear: () => warn(''), cancel: () => active.current?.abort() };
}
export function useModel() {
  const [ready, setReady] = useState(installed);
  const [enabled, toggle] = useState(ready);
  const [percent, progress] = useState<number>();
  const task = useModelTask();
  const download = () =>
    task.run(async (signal) => {
      progress(0);
      try {
        const result = await installModel(signal, progress);
        if (!result.ok) return task.report(result.error.code);
        setReady(true);
        toggle(true);
      } finally {
        progress(undefined);
      }
    });
  const remove = () =>
    task.run(async () => {
      if (!removeModel().ok) return task.report('storage');
      setReady(false);
      toggle(false);
    });
  function preview(text: string, show: (batch: Batch) => void) {
    return task.run(async (signal) => {
      const result = await generate(text, enabled ? runtime : null, signal);
      if (result.ok) show(result.value);
      else task.report(result.error.code);
    });
  }
  const running = task.busy && percent === undefined;
  return { ...task, ready, enabled, toggle, percent, running, preview, download, remove };
}
