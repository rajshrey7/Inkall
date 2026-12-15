import { distinct, facts } from './facts';
import { pair } from './rules';

export interface DraftCard {
  source?: 'rule' | 'llm';
  quote?: string;
  front: string;
  back: string;
}
export function generateDefinitions(notes: string): DraftCard[] {
  return distinct(facts(notes).flatMap((line) => pair(line) ?? []));
}
