import { useEffect, useState, useRef } from 'react';
import { requireOptionalNativeModule } from 'expo';
import { recognize, countPages, type Reader } from '../ocr';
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
      return warn('Choose an unlocked PDF that contains pages.');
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
export function useCapture(append: (text: string) => void) {
  const { busy, error, warn, run } = useImportTask();
  const [doc, setDoc] = useState<Document>();
  const [page, select] = useState('1');
  useEffect(
    () => () => {
      if (doc) discard(doc);
    },
    [doc],
  );

  async function read(source: Source, n?: number) {
    const result = await recognize(reader, source.uri, n);
    if (!result.ok)
      return warn(
        result.error.code === 'OCR_EMPTY'
          ? 'No text found. Try a sharper image or another page.'
          : 'Could not read this page. Try another file.',
      );
    append(result.value);
    if (n && doc && n < doc.pages) select(String(n + 1));
  }
  function open(next: Document) {
    setDoc(next);
    select('1');
  }
  return {
    busy,
    error,
    doc,
    page,
    select,
    close: () => {
      setDoc(undefined);
      warn('');
    },
    choose: (kind: InputKind) => run(() => chooseSource(kind, warn, open, read)),
    add: () => doc && run(() => read(doc, Number(page))),
  };
}
