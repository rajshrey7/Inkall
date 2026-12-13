function key(value) {
  return value.normalize('NFC').trim().replace(/\s+/gu, ' ');
}

function compare(expected, cards) {
  const remaining = expected.map(([question, answer]) => [key(question), key(answer)]);
  const mismatches = [];
  for (const { front, back } of cards) {
    const index = remaining.findIndex(([q, a]) => q === key(front) && a === key(back));
    if (index < 0) mismatches.push([front, back]);
    else remaining.splice(index, 1);
  }
  return { missing: remaining, extra: mismatches, matched: expected.length - remaining.length };
}

function evaluate(examples, generate) {
  const scores = {};
  const failures = [];
  for (const { group, notes, expected } of examples) {
    const cards = generate(notes);
    const result = compare(expected, cards);
    const passed = result.missing.length === 0 && result.extra.length === 0;
    if (!passed) failures.push({ group, notes, ...result });
    for (const name of [group, 'total']) {
      const row = (scores[name] ??= { exact: 0, notes: 0, matched: 0, expected: 0, returned: 0 });
      row.notes++;
      row.exact += Number(passed);
      row.matched += result.matched;
      row.expected += expected.length;
      row.returned += cards.length;
    }
  }
  return { scores, failures };
}
module.exports = { compare, evaluate };
