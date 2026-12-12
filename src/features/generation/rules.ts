import { generateDefinitions, type DraftCard } from './index';

function sentenceCard(line: string): DraftCard | undefined {
  const fact = line.replace(/[.!]$/, '').trim();
  const match =
    /^(.{1,85}?)\s+(is|are|was|were|means|refers to|stands for|consists of|has|have|contains|uses|stores|converts|produces)\s+(.+)$/i.exec(
      fact,
    );
  if (match) {
    const [, subject, verb, answer] = match;
    if (!/^(it|they|this|these|those|he|she)$/i.test(subject)) {
      const key = verb.toLowerCase();
      if (/^(is|are|was|were)$/.test(key))
        return { front: 'What ' + key + ' ' + subject + '?', back: answer };
      const base: Record<string, string> = {
        means: 'mean',
        'refers to': 'refer to',
        'stands for': 'stand for',
        'consists of': 'consist of',
        has: 'have',
        have: 'have',
        contains: 'contain',
        uses: 'use',
        stores: 'store',
        converts: 'convert',
        produces: 'produce',
      };
      return {
        front:
          'What ' +
          (key === 'have' ? 'do' : 'does') +
          ' ' +
          subject +
          ' ' +
          base[key] +
          '?',
        back: answer,
      };
    }
  }
  if (fact.split(/\s+/).length < 4 || line.endsWith('?')) return;
  const terms = fact.match(/[\p{L}\p{N}][\p{L}\p{N}'-]*/gu) ?? [];
  const target =
    terms.find((word) => /^\d{2,}$/.test(word)) ??
    terms.sort((a, b) => b.length - a.length)[0];
  if (!target || target.length < 2) return;
  return { front: line.replace(target, '_____'), back: target };
}

export function fromNotes(notes: string): DraftCard[] {
  const unique = new Map<string, DraftCard>();
  for (const raw of notes.split(/\r?\n/)) {
    const line = raw
      .trim()
      .replace(/^(?:[-*•]|\d+[.)])\s+/, '')
      .replace(/\s+/g, ' ');
    if (!line || line.endsWith(':')) continue;
    const definition = generateDefinitions(line)[0];
    const drafts =
      definition && !line.includes('://')
        ? [definition]
        : line.split(/(?<=[.!?])\s+(?=[\p{Lu}\d])/u).map(sentenceCard);
    for (const draft of drafts) {
      if (!draft) continue;
      unique.set(JSON.stringify(draft).toLowerCase(), draft);
    }
  }
  return [...unique.values()];
}
