import type { Result } from '../../core';
import type { Batch } from '../generation/generate';
import type { Question } from '../quiz/generator';
import { request } from './service';

export type Job = { token: string; signal: AbortSignal; status: (s: string) => void };
export type Fact = { id: string; front: string; back: string };
const failed = { ok: false, error: { code: 'CLOUD_FAILED' } } as const;
export function sections(value: string, target: number) {
  const n = Math.max(
    Math.ceil(value.length / 12000),
    Math.min(Math.ceil(target / 20), Math.ceil(value.length / 1500)),
  );
  const chunks: string[] = [];
  let rest = value.trim();
  while (rest.length) {
    const width = Math.min(15000, Math.ceil(rest.length / Math.max(1, n - chunks.length)));
    let cut = width;
    if (width < rest.length) {
      const start = Math.floor(width * 0.65);
      const window = rest.slice(start, Math.min(16000, width + 250, rest.length - 1));
      const boundary = Math.max(window.lastIndexOf('\n'), window.lastIndexOf('. '));
      if (boundary >= 0) cut = start + boundary + 1;
      else if (window.lastIndexOf(' ') >= 0) cut = start + window.lastIndexOf(' ');
    }
    if (cut < rest.length && /[\uD800-\uDBFF]/.test(rest[cut - 1])) cut++;
    chunks.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  return chunks;
}
const normalize = (v: string) =>
  v
    .trim()
    .toLowerCase()
    .replace(/[?!.]+$/, '')
    .replace(/\s+/g, ' ');
export async function study(notes: string, goal: number, job: Job): Promise<Result<Batch>> {
  const target = goal || 100;
  const chunks = sections(notes, target);
  const cards: Batch['cards'] = [];
  const quotes = new Set<string>(),
    questions = new Set<string>(),
    highlights = new Set<string>();
  let skipped = 0;
  sectionsLoop: for (let i = 0; i < chunks.length && cards.length < target; i++) {
    const quota = Math.ceil((target - cards.length) / (chunks.length - i));
    const exclude: string[] = [];
    for (let pass = 0; pass < Math.ceil(quota / 10) + 1 && exclude.length < quota; pass++) {
      const limit = Math.min(20, quota - exclude.length);
      job.status('Section ' + (i + 1) + ' of ' + chunks.length + ' · ' + cards.length + ' cards');
      const result = await request('study', chunks[i], job.token, job.signal, { limit, exclude });
      if (!result.ok) {
        if (result.error.code === 'AI_LIMIT' && cards.length) {
          skipped += chunks.length - i;
          break sectionsLoop;
        }
        if (result.error.code !== 'CLOUD_FAILED') return result;
        skipped++;
        break;
      }
      const before = cards.length;
      result.value.highlights.forEach((h) => highlights.add(h));
      for (const card of result.value.cards.slice(0, limit)) {
        const id = normalize(card.front),
          fact = normalize(card.quote) + '|' + normalize(card.back);
        if (
          questions.has(id) ||
          quotes.has(fact) ||
          !chunks[i].includes(card.quote) ||
          !card.quote.includes(card.back)
        )
          continue;
        cards.push({ ...card, source: 'llm' });
        exclude.push(card.front);
        questions.add(id);
        quotes.add(fact);
      }
      if (before === cards.length || (!goal && result.value.cards.length < limit && pass > 0)) break;
    }
  }
  if (!cards.length) return failed;
  const message = [
    (goal ? cards.length + ' of ' + goal + ' requested' : 'Automatic coverage') +
      ' · Check each source before saving.',
    skipped ? 'Incomplete coverage. ' + skipped + ' sections could not be completed.' : '',
    ...[...highlights].slice(0, 3),
  ]
    .filter(Boolean)
    .join('\n');
  return { ok: true, value: { cards, message } };
}
export async function quiz(cards: Fact[], job: Job): Promise<Result<Question[]>> {
  const items: Question[] = [];
  for (let offset = 0; offset < cards.length; offset += 10) {
    const batch = cards.slice(offset, offset + 10);
    job.status('Preparing questions ' + (offset + 1) + '–' + (offset + batch.length));
    const result = await request(
      'quiz',
      batch.map(({ front, back }) => ({ front, back })),
      job.token,
      job.signal,
    );
    if (!result.ok) return result;
    for (const { index, wrong, explanation } of result.value.items) {
      const card = batch[index];
      if (!card || items.some((q) => q.cardId === card.id)) continue;
      const options = [...wrong];
      options.splice(Math.floor(Math.random() * 4), 0, card.back);
      if (new Set(options.map(normalize)).size !== 4) continue;
      items.push({
        cardId: card.id,
        kind: 'mcq',
        answer: card.back,
        prompt: card.front,
        options,
        explanation,
      });
    }
  }
  return items.length ? { ok: true, value: items } : failed;
}
