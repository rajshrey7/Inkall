import type { DraftCard } from './index';
import { badTopic, distinct, facts, fragment } from './facts';

const verbs =
  'absorb release produce require transport carry use store contain convert follow manage protect connect support prevent allow provide return remove add transfer include encode reduce increase decrease measure represent maintain perform control regulate cause depend_on refer_to consist_of stand_for lead_to mean hold help break_down supply bind_to filter keep enable form create generate process send receive pass turn take_place occur happen move function work act_as differ_from separate';
const forms = new Map<string, [string, string]>();
for (const word of [...verbs.split(' '), 'have']) {
  const [head, ...tail] = word.split('_');
  const singular =
    head === 'have'
      ? 'has'
      : head.endsWith('y') && !/[aeiou]y$/.test(head)
        ? head.slice(0, -1) + 'ies'
        : head + (/(ss|sh|ch|x|o)$/.test(head) ? 'es' : 's');
  const base = [head, ...tail].join(' ');
  forms.set(base, ['do', base]);
  forms.set([singular, ...tail].join(' '), ['does', base]);
}
const relation = new RegExp(
  '^(.{1,85}?)\\s+(is|are|was|were|' + [...forms.keys()].join('|') + ')\\s+(.+)$',
  'i',
);
const question = (front: string, back: string) => ({ front: front + '?', back: back.trim() });
function topic(s: string) {
  if (
    /^(?:A|An|The|Plants|Leaves|Roots|Cells|Animals|Computers|Photosynthesis|Water|Light|Data|Stacks|Queues|Trees|Arrays|Objects|Functions|Processes|Variables|Electrons|Atoms|Enzymes)\b/.test(
      s,
    )
  )
    return s[0].toLowerCase() + s.slice(1);
  return s;
}

function linking(subject: string, verb: string, answer: string) {
  const purpose = /^used (?:to|for) (.+)$/i.exec(answer);
  if (purpose) return question('What ' + verb + ' ' + subject + ' used for', answer.slice(5));
  const measured = /^measured in (.+)$/i.exec(answer);
  if (measured) return question('In what units ' + verb + ' ' + subject + ' measured', measured[1]);
  const passive =
    /^(\w+(?:ed|en)|made|built|found|known|stored|held|written|driven|done) (by|in|at|from|of|as|through|with) (.+)$/i.exec(
      answer,
    );
  if (passive) {
    const [, action, prep, object] = passive;
    if (/^(in|at)$/.test(prep)) return question('Where ' + verb + ' ' + subject + ' ' + action, object);
    return question('What ' + verb + ' ' + subject + ' ' + action + ' ' + prep, object);
  }
  const capital = /^the capital (?:city )?of (.+)$/i.exec(answer);
  if (capital) return question('What ' + verb + ' the capital of ' + capital[1], subject);
  const reason = answer.split(/\s+because\s+/i);
  if (reason.length === 2) return question('Why ' + verb + ' ' + subject + ' ' + reason[0], reason[1]);
  if (/^(?:in|at|on) /i.test(answer)) return question('Where ' + verb + ' ' + subject, answer);
  if (/^not\b/i.test(answer)) return;
  return question('What ' + verb + ' ' + subject, answer);
}
function action(subject: string, verb: string, object: string) {
  const [aux, base] = forms.get(verb)!;
  const stem = aux + ' ' + subject + ' ' + base;
  const parts = object.split(/\s+because\s+/i);
  if (parts.length === 2) return question('Why ' + stem + ' ' + parts[0], parts[1]);
  if (base === 'have') {
    const counted = /^(\d+|one|two|three|four|five|six|seven|eight|nine|ten) (.+)$/i.exec(object);
    if (counted) return question('How many ' + counted[2] + ' ' + stem, counted[1]);
  }
  if (base === 'convert' || base === 'turn') {
    const [input, output] = object.split(/\s+into\s+/i);
    if (output) return question('What ' + stem + ' ' + input + ' into', output);
  }
  if (/^(?:occur|take place|happen|move|work|function)$/.test(base)) {
    if (/^(in|at|inside|on|from|through)\b/i.test(object)) return question('Where ' + stem, object);
    if (/^(during|when|after|before)\b/i.test(object)) return question('When ' + stem, object);
    if (/^by /i.test(object)) return question('How ' + stem, object);
    return;
  }
  const purpose = /^(.+?) to (\w.+)$/.exec(object);
  if (purpose && base === 'use') return question('What ' + stem + ' to ' + purpose[2], purpose[1]);
  if (base === 'store' && / in .+ order$/i.test(object)) {
    const [items, order] = object.split(' in ');
    return question('In what order ' + stem + ' ' + items, order);
  }
  return question('What ' + stem, object);
}
function sentence(line: string): DraftCard | undefined {
  const fact = line.replace(/[.!]$/, '').trim();
  if (fragment(fact) || fact.endsWith('?')) return;
  const pair = /^(.{1,80}?)(?:\s*:\s*|\s+[-–—]\s+|\s*→\s*)(.+)$/.exec(fact);
  if (pair) {
    const term = pair[1].trim(),
      answer = pair[2].trim();
    if (term.endsWith('?')) return { front: term, back: answer };
    if (badTopic(term) || /\d:\d/.test(fact) || relation.test(term)) return;
    if (/^(function|role|purpose|importance|meaning|structure) of /i.test(term))
      return question('What is the ' + term[0].toLowerCase() + term.slice(1), answer);
    if (/^(types|examples|components|causes|effects|advantages|disadvantages) of /i.test(term))
      return question('What are the ' + term[0].toLowerCase() + term.slice(1), answer);
    return question('What is ' + term, answer);
  }
  const match = relation.exec(fact);
  if (match && !badTopic(match[1])) {
    const [, subject, verb, answer] = match;
    const key = verb.toLowerCase();
    return forms.has(key) ? action(topic(subject), key, answer) : linking(topic(subject), key, answer);
  }
  const year = /^(.{6,120}) in ((?:1|2)\d{3})$/.exec(fact);
  if (year && !badTopic(year[1])) return { front: year[1] + ' in _____.', back: year[2] };
}
export function fromNotes(notes: string): DraftCard[] {
  const input = facts(notes);
  const drafts: DraftCard[] = [];
  for (let i = 0; i < input.length; i++) {
    const line = input[i].replace(/^Q(?:uestion)?\s*\d*\s*[:.)]\s*/i, '');
    const qa = /^(.+\?)\s*(?:A(?:ns(?:wer)?)?\s*[:.)]\s*)?(.+)$/i.exec(line);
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
    const draft = sentence(line);
    if (draft) drafts.push(draft);
  }
  return distinct(drafts);
}
