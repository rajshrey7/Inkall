import { useState } from 'react';
import { Text, View } from 'react-native';
import { Action, useSkin } from '../../ui/kit';
import { Access } from './Access';
import { configured, request } from './service';
import { study } from './jobs';
import type { Batch } from '../generation/generate';
export function Targets({
  options,
  value,
  set,
}: {
  options: number[];
  value: number;
  set: (n: number) => void;
}) {
  const { s } = useSkin();
  return (
    <View style={[s.row, { flexWrap: 'wrap' }]}>
      {options.map((n) => (
        <Action
          key={n}
          title={String(n || 'Auto')}
          tone={n === value ? 'primary' : 'soft'}
          onPress={() => set(n)}
        />
      ))}
    </View>
  );
}
type Props = { disabled?: boolean; value: string } & (
  { kind: 'read'; done: (text: string) => void } | { kind: 'study'; done: (data: Batch) => void }
);
export function Cloud(props: Props) {
  const { s } = useSkin();
  const [goal, set] = useState(0);
  if (!configured) return null;
  const value = props.value.trim();
  if (props.kind === 'read')
    return (
      <Access
        title="Read page with Gemini"
        scope="Send the displayed page including background details. Check all quantities before accepting."
        run={({ token, signal }) => request('read', value, token, signal)}
        done={(data) => props.done(data.text)}
      />
    );
  const issue =
    value.length > 120000
      ? 'Split notes into groups of 120,000 characters or less.'
      : value.includes('[?]')
        ? 'Resolve [?] marks first.'
        : '';
  return (
    <View style={s.panel}>
      <Text style={s.title}>Flashcard target</Text>
      <Targets options={[0, 10, 25, 50, 100]} value={goal} set={set} />
      <Text style={s.hint}>
        Auto covers up to 100 facts. Short notes may yield fewer cards. Check numbers and units first.
      </Text>
      {!!issue && <Text style={s.error}>{issue}</Text>}
      <Access
        title="Generate with Gemini"
        disabled={props.disabled || !!issue || !value}
        scope="Send all text in Your notes in sections for highlights and source-backed flashcards."
        run={(job) => study(value, goal, job)}
        done={props.done}
      />
    </View>
  );
}
