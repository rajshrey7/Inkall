import type { DraftCard } from './index';
import { badTopic, distinct, facts, fragment } from './facts';
import { definition, exactBlank } from './wording';
import { relation, statement } from './relations';

export function pair(line: string) {
  const found = /^(.{1,80}?)(?:\s*:\s*|\s+[-–—]\s+|\s*→\s*)(.+)$/.exec(line);
  if (!found || /\d:\d/.test(line)) return;
  const term = found[1].trim(),
    answer = found[2].trim();
  if (fragment(term) || relation.test(term)) return;
  return definition(term, answer);
}
function clauseCards(line: string) {
  const compound = /^(.+?) (?:and|but) ([a-z]+s .+)$/i.exec(line);
  if (!compound) return;
  const first = relation.exec(compound[1]);
  const second = relation.exec('X ' + compound[2]);
  if (
    !first ||
    !second ||
    second[1] !== 'X' ||
    !/^(?:is|was|has|[a-z]+s)$/.test(first[2]) ||
    /^(?:is|was|has)$/.test(second[2])
  )
    return;
  const a = statement(compound[1]),
    b = statement(first[1] + ' ' + compound[2]);
  if (a && b) return [a, b];
}
export function prompts(line: string): DraftCard[] {
  const fact = line.replace(/[.!]$/, '').trim();
  if (fragment(fact) || fact.endsWith('?')) return [];
  const entry = pair(fact);
  if (entry) return [entry];
  if (fact.includes(':')) return [];
  const both = clauseCards(fact);
  if (both) return both;
  const card = statement(fact);
  if (card) return [card];
  const year = /^(.{6,120}) in ((?:1|2)\d{3})$/.exec(fact);
  if (year && !badTopic(year[1])) return [{ front: year[1] + ' in _____.', back: year[2] }];
  const condition = /^(.{5,}) (?:without|unless|except) (.{4,})$/i.exec(fact);
  if (condition && !badTopic(condition[1].split(' ').slice(0, 2).join(' '))) {
    const gap = exactBlank(line, condition[2]);
    if (gap) return [gap];
  }
  const negative = /^(.+?) (?:cannot|must not|does not|do not|is not|are not) (.{4,})$/i.exec(fact);
  if (negative && !badTopic(negative[1])) {
    const gap = exactBlank(line, negative[1]);
    if (gap) return [gap];
  }
  return [];
}
export function fromNotes(notes: string): DraftCard[] {
  const input = facts(notes);
  const drafts: DraftCard[] = [];
  for (let i = 0; i < input.length; i++) {
    const line = input[i].replace(/^Q(?:uestion)?\s*\d*\s*[:.)]\s*/i, '');
    const qa = /^([^?]+\?)\s*(?:[:–—-]\s*)?(?:A(?:ns(?:wer)?)?\s*[:.)]\s*)?([^?]+)$/i.exec(line);
    if (qa) {
      drafts.push({ front: qa[1], back: qa[2] });
      continue;
    }
    const next = input[i + 1]?.match(/^(?:A|Ans|Answer)\s*[:.)]\s*(.+)$/i);
    if (line.endsWith('?') && next) {
      drafts.push({ front: line, back: next[1] });
      i++;
      continue;
    }
    drafts.push(...prompts(line));
  }
  return distinct(drafts);
}
