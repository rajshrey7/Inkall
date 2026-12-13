import { ask, topic, exactBlank, safeSubject } from './wording';
import { badTopic } from './facts';

// Match the complete construction before searching for individual verbs inside it.
export function specific(fact: string) {
  const name =
    /^((?:the |an? )?(?:process|ability|property|study|movement|transfer|method|phenomenon|practice|technique|branch|act|conversion|force|change|rate|type) .{2,155}?) (is|was) (?:called|known as|termed|referred to as) (.+)$/i.exec(
      fact,
    );
  if (name && !/[,?]|\b(?:not|never)\b/i.test(name[1]))
    return ask('What ' + name[2] + ' ' + topic(name[1]) + ' called', name[3]);
  const tool = /^The (.{1,60}?) used to (.{2,85}) is (.+)$/i.exec(fact);
  if (tool) return ask('Which ' + tool[1] + ' is used to ' + tool[2], tool[3]);
  const purpose = /^(.{1,70}?) (can|may|must|should) be used (for|to) (.+)$/i.exec(fact);
  if (purpose && safeSubject(purpose[1]))
    return ask(
      'What ' + purpose[2] + ' ' + topic(purpose[1]) + ' be used for',
      purpose[3] === 'to' ? 'to ' + purpose[4] : purpose[4],
    );
  const property = /^(The .{1,45} of .{1,70}) (is|are) (.+)$/i.exec(fact);
  if (
    property &&
    /^(?:The )?(?:value|unit|speed|mass|charge|magnitude|acceleration|density|length|area|rate|number|time complexity|function|role|purpose|formula)\b/i.test(
      property[1],
    )
  )
    return ask('What ' + property[2] + ' ' + topic(property[1]), property[3]);
  const compare = /^(.{1,70}?) (?:is|are) ((?:[a-z]+er|more \w+|less \w+)) than (.+)$/i.exec(fact);
  if (compare && safeSubject(compare[1])) return exactBlank(fact + '.', compare[2]);
  const identity = /^(.{1,65}?) uniquely identifies (.+)$/i.exec(fact);
  if (identity && !badTopic(identity[1]))
    return ask('What uniquely identifies ' + identity[2], identity[1]);
  return countQuestion(fact);
}
function countQuestion(fact: string) {
  const count =
    /^(.{1,65}?) (has|have) ((?:at most |at least |exactly |up to )?(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)) ((?:[a-z-]+ ){0,2}(?:children|teeth|feet|[a-z-]+s))$/i.exec(
      fact,
    );
  if (count && safeSubject(count[1]) && !/\b(and|or|of|in|to)\b/.test(count[4])) {
    const aux = count[2] === 'has' ? 'does' : 'do';
    return ask('How many ' + count[4] + ' ' + aux + ' ' + topic(count[1]) + ' have', count[3]);
  }
}

export function attribute(subject: string, verb: string, answer: string) {
  const stem = verb + ' ' + subject;
  const length = /^(.+?) (long|wide|high|deep|tall|thick)$/i.exec(answer);
  if (length) return ask('How ' + length[2] + ' ' + stem, length[1]);
  const size = /^(\d+(?:\.\d+)? (?:bits?|bytes?|kilobytes?|megabytes?|[KMGT]B))$/i.exec(answer);
  if (size) return ask('What ' + verb + ' the size of ' + subject, answer);
  if (
    /^(?:mandatory|optional|required|necessary|essential|important|unique|static|dynamic|immutable|mutable|constant|volatile|non-volatile|reversible|irreversible|finite|infinite|possible|impossible|valid|invalid|stable|unstable|true|false|positive|negative|directly proportional|inversely proportional)\b/i.test(
      answer,
    )
  ) {
    const sentence = subject[0].toUpperCase() + subject.slice(1) + ' ' + verb + ' ' + answer + '.';
    return exactBlank(sentence, answer);
  }
  const ordinal =
    /^(?:the )?(?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth) ([\w-]+) (?:from|in|to) /i.exec(
      answer,
    );
  if (ordinal)
    return ask(
      'Which ' + ordinal[1] + ' ' + verb + ' ' + answer.replace(' ' + ordinal[1] + ' ', ' '),
      subject,
    );
  return ask('What ' + stem, answer);
}
