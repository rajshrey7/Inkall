import { File, Paths } from 'expo-file-system';
import type { Result } from '../../core';
import { model } from './index';

const target = () => new File(Paths.document, 'inkall-' + model.sha + '.gguf');
const partial = () => new File(Paths.document, 'inkall-model.part');

export function installed() {
  try {
    return target().size === model.size;
  } catch {
    return false;
  }
}
export function removeModel(): Result<void> {
  try {
    for (const file of [target(), partial()]) if (file.exists) file.delete();
    return { ok: true, value: undefined };
  } catch {
    return { ok: false, error: { code: 'STORAGE_FAILED' } };
  }
}

export async function verifiedPath() {
  const file = target();
  if (file.size !== model.size || (await file.digest('SHA-256')) !== model.sha)
    throw Error('Invalid model');
  return file.uri;
}

export async function installModel(
  signal: AbortSignal,
  progress: (percent: number) => void,
): Promise<Result<void>> {
  const temp = partial();
  try {
    if (temp.exists) temp.delete();
    if (Paths.availableDiskSpace < model.size + 100_000_000)
      return { ok: false, error: { code: 'DISK_FULL' } };
    await File.downloadFileAsync(model.url, temp, {
      signal,
      onProgress: ({ bytesWritten }) =>
        progress(Math.min(99, Math.floor((bytesWritten * 100) / model.size))),
    });
    if (
      temp.size !== model.size ||
      (await temp.digest('SHA-256')) !== model.sha
    )
      return { ok: false, error: { code: 'MODEL_INTEGRITY' } };
    if (signal.aborted) return { ok: false, error: { code: 'CANCELLED' } };
    const dest = target();
    if (dest.exists) dest.delete();
    temp.move(dest);
    return { ok: true, value: undefined };
  } catch {
    return {
      ok: false,
      error: { code: signal.aborted ? 'CANCELLED' : 'DOWNLOAD_FAILED' },
    };
  } finally {
    // move() changes the File object's URI. Only delete the old partial path.
    try {
      const file = partial();
      if (file.exists) file.delete();
    } catch {
      /* Retry on next install. */
    }
  }
}
