import { Text, View } from 'react-native';
import { Action, s } from '../../ui/kit';
import { editLine, type Line } from './service';
import { suggestions } from './spelling';

type Editor = { row: Line; update: (row: Line) => void };
export function Readings({ row, update, rows }: Editor & { rows: Line[] }) {
  const hints = suggestions(row.text, rows);
  const readings = row.readings ?? [];
  const options = Array.from(new Set([...readings, row.draft])).filter((t) => !!t && t !== row.text);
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
      {options.map(
        (text, i) =>
          text && (
            <View key={i} style={s.col}>
              <Text style={s.label}>
                {readings.includes(text)
                  ? 'Raw scan ' + (readings.indexOf(text) + 1)
                  : 'Spelling suggestion'}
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
      {changed && <Text style={s.title}>Suggested spelling · compare with the raw scan</Text>}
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
