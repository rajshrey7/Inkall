import { setMeter } from './meter';
import { z } from 'zod';
import type { Result } from '../../core';

export const endpoint = process.env.EXPO_PUBLIC_INKALL_URL?.replace(/\/$/, '');
export const configured = !!endpoint && /^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(endpoint);
const text = z.string().trim().min(1);
const schema = {
  quiz: z.object({
    items: z
      .array(
        z.object({
          index: z.number().int().nonnegative(),
          wrong: z.array(text).length(3),
          explanation: text,
        }),
      )
      .min(1)
      .max(10),
  }),
  read: z.object({ text: text.max(16000) }),
  study: z.object({
    highlights: z.array(text).max(3),
    cards: z.array(z.object({ front: text, back: text, quote: text })).max(20),
  }),
};
type Kind = keyof typeof schema;
type Output<K extends Kind> = z.infer<(typeof schema)[K]>;
export async function request<K extends Kind>(
  kind: K,
  value: string | { front: string; back: string }[],
  token: string,
  signal: AbortSignal,
  options?: { limit: number; exclude: string[] },
): Promise<Result<Output<K>>> {
  if (!configured || !token.trim() || !(typeof value === 'string' ? value.trim() : value.length))
    return { ok: false, error: { code: 'CLOUD_FAILED' } };
  const controller = new AbortController();
  const stop = () => controller.abort();
  if (signal?.aborted) return { ok: false, error: { code: 'CANCELLED' } };
  signal?.addEventListener('abort', stop);
  const timer = setTimeout(stop, 180000);
  try {
    const response = await fetch(endpoint + '/' + kind, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token.trim(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ value, ...options }),
      signal: controller.signal,
      redirect: 'error',
    });
    const raw = response.headers.get('x-inkall-usage');
    if (raw) setMeter(JSON.parse(raw));
    if (response.status === 401) return { ok: false, error: { code: 'CLOUD_AUTH' } };
    if (response.status === 429) {
      setMeter((await response.json().catch(() => ({}))).usage);
      return { ok: false, error: { code: 'AI_LIMIT' } };
    }
    if (response.ok) return { ok: true, value: schema[kind].parse(await response.json()) as Output<K> };
  } catch {
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', stop);
  }
  return { ok: false, error: { code: 'CLOUD_FAILED' } };
}
