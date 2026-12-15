import { z } from 'zod';
import type { Result } from '../../core';

export const endpoint = process.env.EXPO_PUBLIC_INKALL_URL?.replace(/\/$/, '');
export const configured = !!endpoint && /^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(endpoint);
const text = z.string().trim().min(1);
const schema = {
  read: z.object({ text: text.max(16000) }),
  study: z.object({
    highlights: z.array(text).max(3),
    cards: z
      .array(z.object({ front: text, back: text, quote: text }))
      .min(1)
      .max(20),
  }),
};
type Kind = keyof typeof schema;
type Output<K extends Kind> = z.infer<(typeof schema)[K]>;
export async function request<K extends Kind>(
  kind: K,
  value: string,
  token: string,
  signal: AbortSignal,
): Promise<Result<Output<K>>> {
  if (!configured || !token.trim() || !value.trim()) return { ok: false, error: { code: 'CLOUD_FAILED' } };
  try {
    const response = await fetch(endpoint + '/' + kind, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token.trim(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ value }),
      signal,
      redirect: 'error',
    });
    if (response.status === 401) return { ok: false, error: { code: 'CLOUD_AUTH' } };
    if (response.status === 429) return { ok: false, error: { code: 'AI_LIMIT' } };
    if (response.ok) return { ok: true, value: schema[kind].parse(await response.json()) as Output<K> };
  } catch {}
  return { ok: false, error: { code: 'CLOUD_FAILED' } };
}
