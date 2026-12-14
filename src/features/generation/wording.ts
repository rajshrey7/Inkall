import { badTopic, canonical, contains, fragment } from './facts';
import type { DraftCard } from './index';

export function ask(front: string, back: string): DraftCard {
  return { front: front.trim() + '?', back: back.trim() };
}

// Retain chemical symbols, acronyms and names. Only decapitalize known sentence starters.
export function topic(s: string) {
  const common =
    /^(?:A|An|The|Primary keys?|Foreign keys?|Red blood cells?|White blood cells?|Cloud computing|Chlorophyll|Static methods?|Plants?|Leaves|Roots?|Cells?|Animals?|Computers?|Photosynthesis|Water|Light|Data|Stacks?|Queues?|Trees?|Arrays?|Objects?|Functions?|Processes|Variables?|Electrons?|Atoms?|Enzymes?|Binary search|Linear search|Machine learning|Artificial intelligence|Deep learning|Encapsulation|Inheritance|Polymorphism|Abstraction|Normalization|Recursion|Algorithms?|Deadlocks?|Osmosis|Diffusion|Proteins?|Energy|Electric current|Gravity|Heat|Sound|Metals?|Mitochondria|Respiration|Blood|Air|Types|Examples|Components|Causes|Effects|Advantages|Disadvantages|Role|Purpose|Importance|Structure|Meaning)\b/;
  return common.test(s) ? s[0].toLowerCase() + s.slice(1) : s;
}

export function definition(term: string, meaning: string): DraftCard | undefined {
  if (badTopic(term) || fragment(meaning)) return;
  const value = meaning.trim(),
    noun = topic(term);
  const initials = value
    .match(/\b[\p{L}]/gu)
    ?.join('')
    .toUpperCase();
  if (/^[A-Z]{2,10}$/.test(term) && term === initials)
    return ask('What does ' + term + ' stand for', value);
  if (
    /^(?:stack|queue)$/i.test(term) &&
    /^(?:LIFO|FIFO|(?:last|first)[ -]in[,\s-]+first[ -]out)\b/i.test(value)
  )
    return ask('In what order are elements removed from a ' + noun, value);
  if (/^(function|role|purpose|importance|meaning|structure) of /i.test(term))
    return ask('What is the ' + noun, value);
  if (/^(types|examples|components|causes|effects|advantages|disadvantages) of /i.test(term))
    return ask('What are the ' + noun, value);
  if (/^(?:a|an|the)\s/i.test(noun)) return ask('How would you define ' + noun, value);
  return ask('What does the term “' + term + '” mean', value);
}

// A source-preserving alternative. Never replace a substring of a word or choose
// the wrong occurrence of a repeated answer.
export function exactBlank(line: string, answer: string): DraftCard | undefined {
  const back = answer.trim().replace(/[.!]$/, '');
  const pos = line.indexOf(back);
  if (!back || pos < 0 || line.indexOf(back, pos + 1) >= 0 || line.includes('?') || fragment(line)) return;
  const a = line.slice(0, pos),
    b = line.slice(pos + back.length);
  if (/[\p{L}\p{N}]/u.test((a.at(-1) ?? '') + (b[0] ?? ''))) return;
  const prompt = a + '_____' + b;
  if (contains(prompt, back) || canonical(a + ' ' + b).split(' ').length < 3) return;
  return { front: prompt, back };
}

const date =
  /^(?:(?:the )?\d{1,2}(?:st|nd|rd|th)? )?(?:(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\b|(?:1|2)\d{3}\b|the \d+(?:st|nd|rd|th) century)/i;
const place = /^(?:in|at|on|inside|within|near|under|above|below|between|through|from)$/;
export function location(stem: string, preposition: string, value: string) {
  const prep = preposition.toLowerCase();
  if (date.test(value)) return ask('When ' + stem, value);
  if (/^(before|after|during|when)$/.test(prep)) return ask('When ' + stem, prep + ' ' + value);
  if (prep === 'at' && /^\d/.test(value))
    return ask('At what ' + (/°|kelvin/i.test(value) ? 'temperature' : 'value') + ' ' + stem, value);
  if (place.test(prep)) return ask('Where ' + stem, prep + ' ' + value);
}
export function safeSubject(subject: string) {
  return (
    !badTopic(subject) &&
    !/[,:;?]/.test(subject) &&
    !/^(?:in|at|on|if|when|during|because|after|before|for|as|by|using|to|from|while|a|an|the)$/i.test(
      subject,
    ) &&
    !/\b(?:not|cannot|can|could|may|might|will|would|should|must|does|did|do|have|has|is|are|that|which|who|whose|being|been|to|often|usually|generally|mainly|also|always|only|never|sometimes)\b/i.test(
      subject,
    ) &&
    !/\b(?:the|a|an|of|and|or|for|in|by|with|at|from)$/i.test(subject)
  );
}
