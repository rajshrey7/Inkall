import { measurementReview } from './measurements';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Action, s } from '../../ui/kit';
import { editLine, type Line } from './service';
import { suggestions } from './spelling';

type Editor = { row: Line; update: (row: Line) => void };
export function Readings({ row, update, rows }: Editor & { rows: Line[] }) {
  const hints = suggestions(row.text, rows);
  return (
    <>
      {!!hints.length && <Text style={s.label}>From lines you checked</Text>}
      {hints.map((h) => (
        <Action
          key={h.word}
          title={h.word + ' → ' + h.replacement}
          tone="soft"
          onPress={() => update(editLine(row, h.text))}
        />
      ))}
      <LineHints row={row} update={update} />
      <MeasurementReview row={row} update={update} />
      <WordOptions row={row} update={update} />
      <Alternatives row={row} update={update} />
    </>
  );
}
function Alternatives({ row, update }: Editor) {
  const [expanded, toggle] = useState(false);
  const readings = row.readings ?? [];
  const options = Array.from(new Set([...readings, row.draft])).filter((t) => !!t && t !== row.text);
  return (
    <>
      {options.length > 0 && (
        <Action
          tone="plain"
          title={expanded ? 'Hide other readings' : 'Compare other readings (' + options.length + ')'}
          onPress={() => toggle(!expanded)}
        />
      )}
      {expanded &&
        options.map(
          (text, i) =>
            text && (
              <View key={i} style={s.col}>
                <Text style={s.label}>
                  {readings.includes(text)
                    ? 'Raw scan ' + (readings.indexOf(text) + 1)
                    : 'Suggested reading'}
                </Text>
                <Text selectable style={s.text}>
                  {text}
                </Text>
                <Action tone="soft" title="Use this reading" onPress={() => update(editLine(row, text))} />
              </View>
            ),
        )}
    </>
  );
}
export function Warnings({ row }: { row: Line }) {
  const scans = row.readings ?? [];
  const numbers = scans.map((s) => (s.match(/\d+(?:[.,·:]\d+)*%?/g) ?? []).join(' '));
  const conflict = new Set(numbers).size > 1;
  const changed = !!row.draft && row.text === row.draft && row.draft !== scans[0];
  return (
    <>
      {changed && <Text style={s.title}>Suggested reading · compare with the image</Text>}
      {row.changes?.map(({ from, to, source }) => (
        <Text key={from} style={s.error}>
          Raw scan 1 read {from}. Raw scan {source} read {to}. Verify the value and unit.
        </Text>
      ))}
      {conflict ? (
        <Text style={s.error}>Numbers disagree. Verify each digit, decimal and unit on the image.</Text>
      ) : (
        <Text style={s.hint}>
          {/\d|%/.test(row.text) || numbers.some(Boolean)
            ? 'Check every digit, decimal and unit.'
            : 'Check for missing words, names and negations.'}
        </Text>
      )}
    </>
  );
}

function WordOptions({ row, update }: Editor) {
  const options = row.wordOptions?.filter((word) => word !== row.text.toLowerCase());
  if (row.text !== row.draft || !options?.length) return null;
  return (
    <>
      <Text style={s.label}>Other possible words</Text>
      <Text style={s.hint}>Compare these guesses with the handwriting before choosing one.</Text>
      {options.map((word) => (
        <Action key={word} tone="soft" title={word} onPress={() => update(editLine(row, word))} />
      ))}
    </>
  );
}

function MeasurementReview({ row, update }: Editor) {
  const { ambiguous, options } = measurementReview(row.text, row.readings ?? []);
  return (
    <>
      {!!ambiguous.length && (
        <Text style={s.error}>
          Check {ambiguous.join(', ')} on the image. A handwritten g can look like a separate 9.
        </Text>
      )}
      {row.text === row.draft &&
        options.map((o) => (
          <View key={o.label} style={s.col}>
            <Text style={s.error}>
              Check the leading digit. Scan {o.source} reads {o.to} {o.label}. The draft reads {o.from}{' '}
              {o.label}.
            </Text>
            <Action
              tone="soft"
              title={'Use ' + o.to + ' for ' + o.label}
              onPress={() => update(editLine(row, o.text))}
            />
          </View>
        ))}
    </>
  );
}

function LineHints({ row, update }: Editor) {
  if (row.text !== row.draft || !row.visualHints?.length) return null;
  return (
    <>
      <Text style={s.label}>Check these words against the image</Text>
      {row.visualHints.map(({ from, to }) => (
        <Action
          key={from}
          tone="soft"
          title={from + ' → ' + to}
          onPress={() => update(editLine(row, row.text.replace(new RegExp('\\b' + from + '\\b'), to)))}
        />
      ))}
    </>
  );
}
