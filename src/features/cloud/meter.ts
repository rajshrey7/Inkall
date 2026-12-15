import { useSyncExternalStore } from 'react';
import { z } from 'zod';
const schema = z.object({ day: z.string(), remaining: z.int().nonnegative(), limit: z.int().positive() });
let snapshot: z.infer<typeof schema> | undefined;
const listeners = new Set<() => void>();
export function setMeter(data: unknown) {
  const parsed = schema.safeParse(data);
  if (!parsed.success) return;
  snapshot = parsed.data;
  listeners.forEach((f) => f());
}
export function useMeter() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => {
        listeners.delete(cb);
      };
    },
    () => snapshot,
  );
}
