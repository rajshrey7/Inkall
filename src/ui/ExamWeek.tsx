import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Action, useSkin } from './kit';
import { dayKey } from '../features/progress/calendar';
export function ExamWeek({ plans }: { plans: { deck: { name: string }; examDate: Date | undefined }[] }) {
  const { s, c } = useSkin();
  const [offset, set] = useState(0);
  const today = new Date();
  const at = (n: number) => new Date(today.getFullYear(), today.getMonth(), today.getDate() + n, 12);
  const exams = (n: number) => plans.filter((p) => p.examDate && dayKey(p.examDate) === dayKey(at(n)));
  return (
    <View style={s.panel}>
      <View style={s.spread}>
        <Action title="‹" tone="soft" onPress={() => set(offset - 7)} />
        <Text style={s.title}>
          {at(offset).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}
        </Text>
        <Action title="›" tone="soft" onPress={() => set(offset + 7)} />
      </View>
      <View style={[s.row, { gap: 3 }]}>
        {Array.from({ length: 7 }, (_, i) => {
          const n = Math.floor(offset / 7) * 7 + i,
            d = at(n);
          return (
            <Pressable
              key={n}
              accessibilityRole="button"
              accessibilityLabel={d.toDateString()}
              onPress={() => set(n)}
              style={{
                flex: 1,
                alignItems: 'center',
                paddingVertical: 9,
                borderRadius: 13,
                backgroundColor: n === offset ? c.pine : exams(n).length ? c.rose : c.sky,
              }}
            >
              <Text style={[s.hint, { color: n === offset ? c.onPine : c.ink }]}>
                {'SMTWTFS'[d.getDay()]}
              </Text>
              <Text style={[s.title, { color: n === offset ? c.onPine : c.ink }]}>{d.getDate()}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={s.text}>
        {at(offset).toLocaleDateString()} ·{' '}
        {exams(offset)
          .map((p) => p.deck.name)
          .join(', ') || 'No exams scheduled'}
      </Text>
      {offset !== 0 && <Action title="Back to today" tone="plain" onPress={() => set(0)} />}
    </View>
  );
}
