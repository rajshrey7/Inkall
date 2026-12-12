export interface DraftCard {
  source?: 'rule' | 'llm';
  front: string;
  back: string;
}

export function generateDefinitions(notes: string): DraftCard[] {
  const cards: DraftCard[] = [];
  const seen = new Set<string>();
  for (const raw of notes.split(/\r?\n/)) {
    const line = raw.trim().replace(/^[-*•]\s+/, '');
    const parts = /^(.+?)(?:\s*:\s*|\s+[-–—]\s+)(.+)$/.exec(line);
    if (!parts) continue;
    const term = parts[1].trim();
    const definition = parts[2].trim();
    if (!term || !definition) continue;
    const key = JSON.stringify([term.toLowerCase(), definition.toLowerCase()]);
    if (seen.has(key)) continue;
    seen.add(key);
    cards.push({ front: `What is ${term}?`, back: definition });
  }
  return cards;
}
