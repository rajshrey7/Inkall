import { dictionaryWord } from './context';
import type { Line } from './service';

type Complete = (
  text: string,
  signal: AbortSignal,
  system: string,
  schema: Record<string, unknown>,
) => Promise<string>;
const schema = {
  type: 'object',
  properties: {
    words: { type: 'array', maxItems: 20, items: { type: 'string' } },
  },
  required: ['words'],
  additionalProperties: false,
};
const system =
  'You are a teacher. Identify the subject of these keywords and predict 20 related English terms likely to appear in the same chapter. Respond with individual correctly spelled words. Avoid copying the supplied keywords. Example input: volcano magma mountain. Example output: {"words":["geology","lava","eruption","basalt","crater"]}';

// No generated passage enters notes. These are hints for the spelling search only.
export async function topicWords(rows: Line[], signal: AbortSignal, complete: Complete): Promise<string> {
  const tokens =
    rows
      .map((r) => r.text)
      .join(' ')
      .toLowerCase()
      .match(/\b[a-z]{4,22}\b/g) ?? [];
  const text = Array.from(new Set(tokens)).join(' ').slice(0, 1550);
  if (!text || signal.aborted) return '';
  try {
    const response = await complete(text, signal, system, schema);
    if (signal.aborted) return '';
    const data = JSON.parse(response);
    if (!Array.isArray(data?.words)) return '';
    return data.words
      .slice(0, 20)
      .filter((v: unknown) => typeof v === 'string' && /^[a-z]{5,22}$/i.test(v) && dictionaryWord(v))
      .join(' ');
  } catch {
    return '';
  }
}
