import { ask, location, topic, safeSubject } from './wording';
import { attribute, specific } from './patterns';
import type { DraftCard } from './index';

const verbs =
  'reference check absorb release produce require transport carry use store contain convert follow manage protect connect support prevent allow provide return remove add transfer include encode reduce increase decrease measure represent maintain perform control regulate cause depend_on refer_to consist_of stand_for lead_to mean hold help break_down supply bind_to filter keep enable form create generate process send receive pass turn take_place occur happen move function work act_as differ_from separate identify describe define implement extend inherit_from organize divide classify split sort execute transmit pump circulate exchange handle run enforce accept permit detect restrict specify map compile translate distinguish combine travel rotate revolve_around boil freeze melt flow have';
const forms = new Map<string, [string, string]>();
for (const word of verbs.split(' ')) {
  const [head, ...tail] = word.split('_');
  const singular =
    head === 'have'
      ? 'has'
      : /[^aeiou]y$/.test(head)
        ? head.slice(0, -1) + 'ies'
        : head + (/(ss|sh|ch|x|o)$/.test(head) ? 'es' : 's');
  const base = [head, ...tail].join(' ');
  forms.set(base, ['do', base]);
  forms.set([singular, ...tail].join(' '), ['does', base]);
}
export const relation = new RegExp(
  '^(.{1,90}?)\\s+(is|are|was|were|' + [...forms.keys()].join('|') + ')\\s+(.+)$',
  'i',
);
const leading = /^((?:During|In|At|On|After|Before|For|Under|Within) [^,]{1,60}),\s+(.+)$/i;
const modal = /^(.{1,80}?)\s+(can|may|must|should|will|could|would)\s+(.+)$/i;

function passive(subject: string, verb: string, answer: string) {
  const match =
    /^([a-z]+(?:ed|en)|made|built|found|known|held|written|driven|done|born|sent|kept|taken|given|seen|run|shown|split|set|put|read|cut)( out| up| down)? (by|in|at|on|from|of|as|through|with|into|to|for|during) (.+)$/i.exec(
      answer,
    );
  if (!match) return;
  const [, action, particle = '', prep, object] = match;
  const stem = verb + ' ' + subject + ' ' + action + particle;
  if (/^(?:classified|divided|grouped|split|categorized) into /i.test(answer))
    return ask('How ' + verb + ' ' + subject + ' ' + action, 'into ' + object);
  if (prep === 'on' && /^(trained|tested|based|built|dependent)$/i.test(action))
    return ask('What ' + stem + ' on', object);
  if (prep === 'by' && action === 'carried' && particle === ' out')
    return ask('What carries out ' + subject, object);
  if (prep === 'by' && action === 'given' && /^[A-Z][a-z]/.test(object))
    return ask('Who gave ' + subject, object);
  if (prep === 'by') {
    if (
      /^(?:invented|discovered|written|proposed|introduced|designed|developed|founded|created|formulated)$/i.test(
        action,
      )
    )
      return ask('Who ' + action + ' ' + subject, object);
    if (/^\w+ing\b/i.test(object)) return ask('How ' + stem, 'by ' + object);
    return ask('What ' + stem + ' by', object);
  }
  if (prep === 'through' || prep === 'with') return ask('How ' + stem, prep + ' ' + object);
  return location(stem, prep, object) ?? ask('What ' + stem + ' ' + prep, object);
}
function linking(subject: string, verb: string, answer: string): DraftCard | undefined {
  const stem = verb + ' ' + subject;
  const reason = answer.split(/\s+because\s+/i);
  if (reason.length === 2) return ask('Why ' + stem + ' ' + reason[0], reason[1]);
  const name = /^(?:called|known as|referred to as|termed) (.+)$/i.exec(answer);
  if (name) return ask('What ' + stem + ' called', name[1]);
  const purpose = /^used (to|for) (.+)$/i.exec(answer);
  if (purpose) return ask('What ' + stem + ' used for', purpose[1] === 'to' ? answer.slice(5) : purpose[2]);
  const measure = /^measured in (.+)$/i.exec(answer);
  if (measure) return ask('In what units ' + stem + ' measured', measure[1]);
  const capital = /^the capital (?:city )?of (.+)$/i.exec(answer);
  if (capital) return ask('What ' + verb + ' the capital of ' + capital[1], subject);
  const role = /^(?:responsible for|capable of|composed of|made up of|defined as|based on) (.+)$/i.exec(
    answer,
  );
  if (role) return ask('What ' + stem + ' ' + answer.slice(0, -role[1].length).trim(), role[1]);
  const where = /^(in|at|on|during|inside|within) (.+)$/i.exec(answer);
  if (where) return location(stem, where[1], where[2]);
  const passiveCard = passive(subject, verb, answer);
  if (passiveCard) return passiveCard;
  if (/^(?:not |never |being )/i.test(answer)) return;

  if (/^(?:[a-z]+ed|[a-z]+ing) /i.test(answer) && !/^used\b/.test(answer)) return;
  return attribute(subject, verb, answer);
}
function action(subject: string, aux: string, base: string, object: string) {
  const stem = aux + ' ' + subject + ' ' + base;
  const reason = object.split(/\s+because\s+/i);
  if (reason.length === 2) return ask('Why ' + stem + ' ' + reason[0], reason[1]);
  if (base === 'have' && /^(?:been|to)\b/i.test(object)) return;
  if (base === 'store' && / (temporarily|permanently)$/.test(object))
    return ask(
      'How long ' + stem + ' ' + object.slice(0, object.lastIndexOf(' ')),
      object.slice(object.lastIndexOf(' ') + 1),
    );
  if (base === 'allow' || base === 'enable') {
    const purpose = /^(.+?) to (.+)$/.exec(object);
    if (purpose) return ask('What ' + stem + ' ' + purpose[1] + ' to do', purpose[2]);
  }
  if (/^(convert|translate|turn|divide|split)$/.test(base)) {
    const change = /^(.+?) into (.+)$/.exec(object);
    if (change) return ask('What ' + stem + ' ' + change[1] + ' into', change[2]);
  }
  if (/^(?:occur|take place|happen|move|work|function|travel|flow|freeze|melt|boil|rotate)$/.test(base)) {
    const [prep, ...tail] = object.split(' ');
    if (!tail.length) return;
    if (prep === 'by') return ask('How ' + stem, object);
    if (prep === 'at' && /^(travel|move|flow)$/.test(base)) return ask('How fast ' + stem, tail.join(' '));
    if (prep === 'at' && /^(boil|freeze|melt)$/.test(base))
      return ask('At what temperature ' + stem, tail.join(' '));
    return location(stem, prep, tail.join(' '));
  }
  const purpose = /^(.+?) to (\w.+)$/.exec(object);
  if (purpose && base === 'use') return ask('What ' + stem + ' to ' + purpose[2], purpose[1]);
  const order = /^(.+?) in (.+ order)$/i.exec(object);
  if (base === 'store' && order) return ask('In what order ' + stem + ' ' + order[1], order[2]);
  if (base === 'follow' && /\b(?:LIFO|FIFO|last.in|first.in)\b/i.test(object))
    return ask('Which ordering principle ' + stem, object);
  if (base === 'differ from') return;
  if (/^(?:of|and|or|is|are|to|not|been)\b/i.test(object)) return;
  return ask('What ' + stem, object);
}
function predicate(text: string) {
  // Prefer the finite verb over nouns like "process", "use" or "function".
  const parts = /^(.{1,90}?)\s+(is|are|was|were)\s+(.+)$/i.exec(text);
  const can = modal.exec(text);
  if (can) {
    const m = relation.exec('X ' + can[3]);
    if (!m || m[1] !== 'X' || forms.get(m[2].toLowerCase())?.[0] !== 'do') return;
    return [can[1], m[2], m[3], can[2]];
  }
  if (parts && !/\b(?:that|which|who|where|when|because)\b/i.test(parts[1])) return parts.slice(1);
  // A noun in the subject can also be a base verb. Skip it when followed by "of" or a finite verb.
  const match = relation.exec(text);
  if (!match) return;
  const nested = relation.exec(
    match[3].startsWith('of ') ? text.slice(match[1].length + 1) : 'X ' + match[3],
  );
  if (
    nested &&
    (match[3].startsWith('of ') || nested[1] === 'X') &&
    forms.get(nested[2].toLowerCase())?.[0] === 'does'
  ) {
    const subject = text.slice(0, -nested[3].length - nested[2].length - 2);
    return [subject, nested[2], nested[3]];
  }
  return match.slice(1);
}

export function statement(line: string): DraftCard | undefined {
  const lead = leading.exec(line);
  const text = lead?.[2] ?? line;
  if (/\b(?:cannot|not|never|without|unless|except|neither|nor|n't)\b/i.test(text)) return;
  const special = specific(text);
  if (special) return lead ? contextual(lead[1], special) : special;
  const pieces = predicate(text);
  if (!pieces) return;
  const [raw, verb, object, helper] = pieces;
  if (!safeSubject(raw)) return;
  const key = verb.toLowerCase(),
    form = forms.get(key);
  const subject = topic(raw);
  const card = form ? action(subject, helper ?? form[0], form[1], object) : linking(subject, key, object);
  if (!card || !lead) return card;
  return contextual(lead[1], card);
}
function contextual(context: string, card: DraftCard) {
  if (card.front.includes('_____')) return { ...card, front: context + ', ' + card.front };
  return { ...card, front: context + ', ' + card.front[0].toLowerCase() + card.front.slice(1) };
}
