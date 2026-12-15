import { pages } from './pages';
import type { Job } from '../cloud/jobs';
import { useEffect, useState, useRef } from 'react';
import { requireOptionalNativeModule } from 'expo';
import { handwriting, type Scan, recognize, countPages, readerMessage, type Reader } from '../ocr';
import { discard, pick, type InputKind, type Source } from './index';

const reader = requireOptionalNativeModule<Reader>('InkallReader');
type Document = Source & { pages: number };
type Report = (message: string) => void;
async function chooseSource(
  kind: InputKind,
  warn: Report,
  open: (doc: Document) => void,
  read: (source: Source) => Promise<void>,
) {
  if (!reader) return warn('Install the updated Inkall Android APK to read files.');
  const result = await pick(kind);
  if (!result.ok)
    return warn(
      result.error.code === 'CAMERA_DENIED'
        ? 'Allow camera access in Android settings or choose an image.'
        : 'Could not open that file.',
    );
  const source = result.value;
  if (!source) return;
  if (kind === 'pdf') {
    const count = await countPages(reader, source.uri);
    if (!count.ok) {
      discard(source);
      return warn(readerMessage(count.error.code));
    }
    open({ ...source, pages: count.value });
  } else {
    try {
      await read(source);
    } finally {
      discard(source);
    }
  }
}

function useImportTask() {
  const [busy, setBusy] = useState(false);
  const [error, warn] = useState('');
  const lock = useRef(false);
  async function run(work: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    warn('');
    try {
      await work();
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return { busy, error, warn, run };
}
function useDocument() {
  const [doc, setDoc] = useState<Document>();
  const [page, select] = useState('1');
  useEffect(
    () => () => {
      if (doc) discard(doc);
    },
    [doc],
  );
  function open(next?: Document) {
    setDoc(next);
    select('1');
  }
  return { doc, page, select, open };
}
function useRange(
  doc: Document | undefined,
  page: string,
  append: (text: string) => void,
  select: (v: string) => void,
  open: () => void,
  warn: Report,
) {
  const [last, end] = useState('');
  const from = Number(page),
    to = Number(last || doc?.pages);
  const valid =
    !!doc && /^\d+$/.test(page) && /^\d*$/.test(last) && from >= 1 && to >= from && to <= doc.pages;
  const readRange = (job?: Job) => pages(reader, doc!.uri, from, to, job);
  function done(data: { text: string; next: number; issue: string }) {
    append(data.text);
    warn(data.issue);
    if (data.next > doc!.pages) open();
    else select(String(data.next));
    if (!data.issue) end('');
  }
  async function offline() {
    const result = await readRange();
    if (result.ok) done(result.value);
    else warn(readerMessage(result.error.code));
  }
  return { last, end, valid, from, to, readRange, done, offline };
}
export function useCapture(append: (text: string) => void) {
  const { busy, error, warn, run } = useImportTask();
  const { doc, page, select, open } = useDocument();
  const [manual, setManual] = useState(true);
  const range = useRange(doc, page, append, select, open, warn);
  const [scan, review] = useState<Scan>();
  function accept(text: string) {
    review(undefined);
    append(text);
    if (doc && Number(page) < doc.pages) select(String(Number(page) + 1));
  }
  async function read(source: Source, n?: number) {
    if (manual) {
      const result = await handwriting(reader, source.uri, n);
      if (!result.ok) return warn(readerMessage(result.error.code));
      return review(result.value);
    }
    const result = await recognize(reader, source.uri, n);
    if (!result.ok) return warn(readerMessage(result.error.code));
    accept(result.value);
  }
  return {
    range,
    importOffline: () => run(range.offline),
    busy,
    error,
    doc,
    page,
    select,
    manual,
    setManual,
    scan,
    accept,
    cancel: () => review(undefined),
    close: () => {
      range.end('');
      open();
      warn('');
    },
    choose: (kind: InputKind) => run(() => chooseSource(kind, warn, open, read)),
    add: () => doc && run(() => read(doc, Number(page))),
  };
}
