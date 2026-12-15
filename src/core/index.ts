export type AppErrorCode =
  | 'CANCELLED'
  | 'CAPTURE_NOT_FOUND'
  | 'INVALID_BACKUP'
  | 'BACKUP_FILE'
  | 'REMINDER_DENIED'
  | 'REMINDER_FAILED'
  | 'AI_LIMIT'
  | 'CLOUD_FAILED'
  | 'CLOUD_AUTH'
  | 'MODEL_INTEGRITY'
  | 'DOWNLOAD_FAILED'
  | 'CARD_LIMIT'
  | 'CAMERA_DENIED'
  | 'PICK_FAILED'
  | 'INVALID_GOAL'
  | 'OCR_EMPTY'
  | 'OCR_FILE'
  | 'OCR_PDF'
  | 'OCR_IMAGE'
  | 'OCR_PAGE'
  | 'OCR_MEMORY'
  | 'OCR_ENGINE'
  | 'OCR_FAILED'
  | 'DECK_NOT_FOUND'
  | 'DECK_NAME_TAKEN'
  | 'INVALID_DECK_NAME'
  | 'CARD_TAKEN'
  | 'CARD_NOT_FOUND'
  | 'INVALID_CARDS'
  | 'REVIEW_STALE'
  | 'DISK_FULL'
  | 'STORAGE_FAILED';

export interface AppError {
  code: AppErrorCode;
}

export type Result<T, E = AppError> =
  { ok: true; value: T } | { ok: false; error: E };
