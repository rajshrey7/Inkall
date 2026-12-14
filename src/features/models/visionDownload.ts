import { File, Paths } from 'expo-file-system';
import type { Result } from '../../core';

const base =
  'https://huggingface.co/PaddlePaddle/en_PP-OCRv5_mobile_rec_onnx/resolve/3fafbc3b5dcf93dd72add9f48368be8a3a2cd33b/';
export const assets = [
  {
    url: base + 'inference.onnx',
    size: 7848423,
    sha: 'b5f833dfc5d0eb71da397b4efa06ebeee9b431b690a47d6af40d77d8eabc557f',
  },
  {
    url: base + 'inference.yml',
    size: 3964,
    sha: '27e91d0582f40168aa218303c76e184bc78fa7a5d105aad0cfbad8458b441067',
  },
];
const target = (asset: (typeof assets)[number], part = false) =>
  new File(Paths.document, 'inkall-vision-' + asset.sha + (part ? '.part' : ''));
const size = assets.reduce((total, item) => total + item.size, 0);
let installing = false;

export function hasVision() {
  try {
    return assets.every((item) => target(item).size === item.size);
  } catch {
    return false;
  }
}

export function removeVision(): Result<void> {
  try {
    if (installing) throw Error();
    for (const item of assets) for (const f of [target(item), target(item, true)]) if (f.exists) f.delete();
    return { ok: true, value: undefined };
  } catch {
    return { ok: false, error: { code: 'STORAGE_FAILED' } };
  }
}

export async function visionFiles(): Promise<Result<string[]>> {
  const paths: string[] = [];
  try {
    for (const item of assets) {
      const file = target(item);
      if (file.size !== item.size || (await file.digest('SHA-256')) !== item.sha) throw Error();
      paths.push(file.uri);
    }
    return { ok: true, value: paths };
  } catch {
    return { ok: false, error: { code: 'MODEL_INTEGRITY' } };
  }
}

function clearPartialFiles() {
  for (const item of assets) {
    try {
      const part = target(item, true);
      if (part.exists) part.delete();
    } catch {
      /* Retry on next download. */
    }
  }
}

export async function installVision(
  signal: AbortSignal,
  progress: (n: number) => void,
): Promise<Result<void>> {
  if (installing) return { ok: false, error: { code: 'DOWNLOAD_FAILED' } };
  installing = true;
  try {
    if (Paths.availableDiskSpace < size + 20000000) return { ok: false, error: { code: 'DISK_FULL' } };
    let done = 0;
    for (const item of assets) {
      if (signal.aborted) throw Error();
      const part = target(item, true);
      if (part.exists) part.delete();
      await File.downloadFileAsync(item.url, part, {
        signal,
        onProgress: ({ bytesWritten }) =>
          progress(Math.min(99, Math.floor((100 * (done + bytesWritten)) / size))),
      });
      if (part.size !== item.size || (await part.digest('SHA-256')) !== item.sha)
        return { ok: false, error: { code: 'MODEL_INTEGRITY' } };
      done += item.size;
    }
    if (signal.aborted) throw Error();
    for (const item of assets) {
      const dest = target(item);
      if (dest.exists) dest.delete();
      target(item, true).move(dest);
    }
    return { ok: true, value: undefined };
  } catch {
    return { ok: false, error: { code: signal.aborted ? 'CANCELLED' : 'DOWNLOAD_FAILED' } };
  } finally {
    installing = false;
    clearPartialFiles();
  }
}
