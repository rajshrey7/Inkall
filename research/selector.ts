import { predict, type Model } from './classifier';
import { facts, distinct, fragment } from '../src/features/generation/facts';
import { fromNotes, prompts } from '../src/features/generation/rules';
import { safeSubject, topic } from '../src/features/generation/wording';
import type { DraftCard } from '../src/features/generation';

const passive =
  /^(.{1,75}?) (is|are|was|were) ([a-z]+ed|written|held|kept|built|found|made) (in|on|at|for) (.{1,60})$/;

function select(model: Model, line: string): DraftCard | undefined {
  const hit = passive.exec(line.replace(/[.!]$/, ''));
  if (!hit || fragment(line)) return;
  const [, subject, verb, action, prep, value] = hit;
  if (
    !safeSubject(subject) ||
    /[,;?]|\b(and|or|not|never|unless|except|without|before|after|from|until|to|in|at|on|for)\b/i.test(
      value,
    )
  )
    return;
  const { label } = predict(model, action + ' ' + prep + ' ' + value);
  const stem = verb + ' ' + topic(subject) + ' ' + action;
  if (label === 'language' && prep === 'in' && model.languages.includes(value))
    return { front: 'Which language ' + stem + ' in?', back: value };
  if (label === 'duration' && prep === 'for') return { front: 'How long ' + stem + '?', back: value };
  if (label === 'time' && prep !== 'for') return { front: 'When ' + stem + '?', back: value };
  if (
    label === 'temperature' &&
    prep === 'at' &&
    /(?:°[FC]| K|degrees (?:Celsius|Fahrenheit))$/.test(value)
  )
    return { front: 'At what temperature ' + stem + '?', back: value };
  if (label === 'place' && prep !== 'for' && !/\d/.test(value))
    return { front: 'Where ' + stem + '?', back: prep + ' ' + value };
}

// Keep original parsing for explicit Q&A and inputs outside the model's scope.
// Resolve conflicts across the entire note after wording changes.
export function experimental(model: Model, notes: string) {
  if (notes.includes('?')) return fromNotes(notes);
  const lines = facts(notes);
  const drafts: DraftCard[] = [];
  for (const line of lines) {
    if (passive.test(line.replace(/[.!]$/, '')) && /\b(?:maybe|possibly|unclear|unsure)\b/i.test(line))
      continue;
    const card = select(model, line);
    if (card) drafts.push(card);
    else drafts.push(...prompts(line));
  }
  return distinct(drafts);
}
