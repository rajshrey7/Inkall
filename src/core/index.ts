export type AppErrorCode =
  | 'OCR_EMPTY'
  | 'OCR_FAILED'
  | 'DECK_NOT_FOUND'
  | 'DISK_FULL'
  | 'STORAGE_FAILED';

export interface AppError {
  code: AppErrorCode;
}

export type Result<T, E = AppError> =
  | { ok: true; value: T }
  | { ok: false; error: E };
