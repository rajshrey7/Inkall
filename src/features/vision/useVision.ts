import { useEffect, useRef, useState } from 'react';
import { requireOptionalNativeModule } from 'expo';
import type { AppErrorCode } from '../../core';
import { hasVision, installVision, removeVision } from '../models/visionDownload';
import { extract, type Line, type Rect, type VisualReader } from './service';

import { installed } from '../models/download';
import { completeStructured } from '../models/runtime';
import { readPage } from './context';
import { topicWords } from './proofread';
const reader = requireOptionalNativeModule<VisualReader>('InkallReader');
const messages: Partial<Record<AppErrorCode, string>> = {
  MODEL_INTEGRITY: 'Reader verification failed. Remove it and download it again.',
  DISK_FULL: 'Free up at least 28 MB and try again.',
  DOWNLOAD_FAILED: 'Download failed. Check your connection and retry.',
  AI_LIMIT: 'More than 40 lines detected. Select a smaller area.',
  OCR_EMPTY: 'No lines detected. Select a close-up and try single-line mode.',
  OCR_MEMORY: 'Low memory. Try a smaller selection.',
  STORAGE_FAILED: 'Could not remove the reader.',
  CANCELLED: '',
};
function useTask() {
  const current = useRef<AbortController | null>(null);
  const [status, setStatus] = useState('');
  const [error, warn] = useState('');
  useEffect(() => () => current.current?.abort(), []);
  async function run(label: string, work: (signal: AbortSignal) => Promise<AppErrorCode | undefined>) {
    if (current.current) return;
    const job = (current.current = new AbortController());
    warn('');
    setStatus(label);
    try {
      const code = await work(job.signal);
      if (code && !job.signal.aborted)
        warn(messages[code] ?? 'Could not read this area. Try a closer crop or the original scan.');
    } catch {
      warn('Could not open the offline reader.');
    } finally {
      current.current = null;
      setStatus('');
    }
  }
  return { status, error, run, setStatus, stop: () => current.current?.abort() };
}
function usePack(task: ReturnType<typeof useTask>) {
  const [ready, setReady] = useState(hasVision);
  const install = () =>
    task.run('Starting download…', async (signal) => {
      const result = await installVision(signal, (n) => task.setStatus('Downloading reader · ' + n + '%'));
      setReady(hasVision());
      return result.ok ? undefined : result.error.code;
    });
  const remove = () =>
    task.run('Removing reader…', async () => {
      const result = removeVision();
      setReady(hasVision());
      return result.ok ? undefined : result.error.code;
    });
  return { ready, install, remove };
}
export function useVision(preview: string) {
  const task = useTask();
  const [ai, toggleAI] = useState<boolean | undefined>(() => (installed() ? true : undefined));
  const [feedback, report] = useState('');
  const pack = usePack(task);
  const [rows, setRows] = useState<Line[]>([]);
  const read = (rect: Rect, single: boolean, vocabulary: string) =>
    task.run('Reading lines and smaller groups of words on this device…', async (signal) => {
      if (!reader?.readVision) return 'OCR_ENGINE';
      const result = await extract(reader, preview, rect, single, signal);
      if (!result.ok) return result.error.code;
      if (signal.aborted) return;
      if (ai) task.setStatus('Looking for related terms with on-device AI…');
      const words = ai ? await topicWords(result.value, signal, completeStructured) : '';
      if (signal.aborted) return;
      task.setStatus('Comparing spellings across the page…');
      report(
        ai && !words
          ? 'AI returned no usable hints. Using offline spelling.'
          : words
            ? 'AI spelling hints enabled.'
            : 'Offline spelling enabled.',
      );
      setRows(readPage(result.value, vocabulary + ' ' + words));
    });
  return {
    ...task,
    ai,
    toggleAI,
    feedback,
    ...pack,
    rows,
    setRows,
    read,
    available: !!reader?.readVision,
  };
}
