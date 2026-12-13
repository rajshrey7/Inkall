import { uuid } from 'expo';
import type { AppErrorCode } from './index';

export const clock = { now: () => Date.now() };
export const newId = () => uuid.v4();
// Only codes cross this diagnostic boundary. Never pass a note or a filename.
export function logFailure(code: AppErrorCode) {
  if (typeof __DEV__ !== 'undefined' && __DEV__) console.warn('Inkall', code);
}
