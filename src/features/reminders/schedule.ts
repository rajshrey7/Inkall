export type Alarm = { id: string; minute: number } | { id: string; when: number };
export const prefix = 'inkall.study.';
export interface LocalAlarms {
  allow: (ask: boolean) => Promise<boolean>;
  list: () => Promise<string[]>;
  add: (alarm: Alarm) => Promise<void>;
  cancel: (id: string) => Promise<void>;
}
export function desired(minute: number | null, dates: (number | null)[], now: number): Alarm[] {
  if (minute === null) return [];
  const alarms: Alarm[] = [{ id: prefix + 'daily.' + minute, minute }];
  for (const date of new Set(dates)) {
    const when = Number(date) - 48 * 3600000;
    if (when > now) alarms.push({ id: prefix + 'exam.' + when, when });
  }
  return alarms;
}
export async function reconcile(api: LocalAlarms, wanted: Alarm[]) {
  const ids = await api.list();
  for (const a of wanted) if (!ids.includes(a.id)) await api.add(a);
  for (const id of ids) if (id.startsWith(prefix) && !wanted.some((a) => a.id === id)) await api.cancel(id);
}
