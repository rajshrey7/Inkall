import type { Result } from '../../core';
import { advanced, storage } from '../../db';
import { desired, reconcile } from './schedule';
const key = 'reminderMinute';
async function sync(change?: number | null): Promise<Result<number | null>> {
  try {
    const prev = await advanced.readSetting(key);
    if (!prev.ok) return prev;
    if (change === undefined && !prev.value) return { ok: true, value: null };
    const old = prev.value && prev.value !== 'off' ? Number(prev.value) : null;
    const next = change === undefined ? old : change;
    const { alarms } = await import('./native');
    if (next !== null && !(await alarms.allow(change !== undefined)))
      return { ok: false, error: { code: 'REMINDER_DENIED' } };
    const decks = await storage.list();
    if (!decks.ok) return decks;
    const plan = (value: number | null) =>
      desired(
        value,
        decks.value.map((d) => d.examDate),
        Date.now(),
      );
    try {
      await reconcile(alarms, plan(next));
      if (change !== undefined) {
        const write = await advanced.writeSetting(key, next === null ? 'off' : String(next));
        if (!write.ok) throw Error();
      }
    } catch {
      await reconcile(alarms, plan(old));
      throw Error();
    }
    return { ok: true, value: next };
  } catch {
    return { ok: false, error: { code: 'REMINDER_FAILED' } };
  }
}
let pending = Promise.resolve();
export function reminders(change?: number | null) {
  const result = pending.then(() => sync(change));
  pending = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
}
