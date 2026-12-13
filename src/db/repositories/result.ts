import { logFailure } from '../../core/runtime';
import type { AppErrorCode, Result } from '../../core';

export class StorageError extends Error {
  constructor(readonly code: AppErrorCode) {
    super(code);
  }
}

export async function run<T>(operation: () => T): Promise<Result<T>> {
  try {
    return { ok: true, value: operation() };
  } catch (error) {
    if (error instanceof StorageError) return { ok: false, error: { code: error.code } };
    const full = /SQLITE_FULL|disk is full/i.test(String(error));
    logFailure(full ? 'DISK_FULL' : 'STORAGE_FAILED');
    return {
      ok: false,
      error: { code: full ? 'DISK_FULL' : 'STORAGE_FAILED' },
    };
  }
}
