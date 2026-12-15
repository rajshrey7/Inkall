import { useContext, useState } from 'react';
import { View, Text } from 'react-native';
import { Theme, Action, Field, useSkin } from './kit';
import type { summarize } from '../features/progress/calendar';
export function Preferences() {
  const { mode, name, save } = useContext(Theme);
  const [draft, edit] = useState(name);
  const { s } = useSkin();
  return (
    <View style={s.panel}>
      <Text style={s.h2}>Make it yours</Text>
      <Field
        placeholder="Name for your greeting"
        accessibilityLabel="Display name"
        value={draft}
        onChangeText={edit}
        maxLength={28}
      />
      {draft !== name && (
        <Action
          title="Save name"
          onPress={() => {
            edit(draft.trim());
            save(mode, draft.trim());
          }}
        />
      )}
      <Text style={s.label}>Appearance</Text>
      <View style={[s.row, { flexWrap: 'wrap' }]}>
        {['System', 'Light', 'Dark'].map((m) => (
          <Action key={m} title={m} tone={mode === m ? 'primary' : 'soft'} onPress={() => save(m, name)} />
        ))}
      </View>
    </View>
  );
}
export function Insights({ history, goal, weekTotal, previous, recall }: ReturnType<typeof summarize>) {
  const { s, c } = useSkin();
  const delta = weekTotal - previous;
  return (
    <View style={s.panel}>
      <Text style={s.label}>Last 28 days</Text>
      <Text style={s.h2}>{history.filter((d) => d.total > 0).length} active days</Text>
      <View style={[s.row, { gap: 4 }]}>
        {history.map(({ date, total }) => (
          <View
            key={+date}
            accessible
            accessibilityLabel={date.toDateString() + ' ' + total + ' reviews'}
            style={{
              flex: 1,
              height: 26,
              borderRadius: 5,
              backgroundColor: total >= goal ? c.pine : total ? c.mint : c.line,
            }}
          />
        ))}
      </View>
      <Text style={s.hint}>
        {delta === 0
          ? 'Same number of reviews as last week'
          : Math.abs(delta) + (delta > 0 ? ' more' : ' fewer') + ' reviews than the previous seven days'}
      </Text>
      <Text style={s.title}>Weekly recall</Text>
      <View style={s.spread}>
        {recall.map((r, i) => (
          <View key={i} style={{ flex: 1, gap: 6 }}>
            <Text style={s.label}>{i === 3 ? 'Now' : '−' + (3 - i) + 'w'}</Text>
            <View
              style={{ height: 45, borderRadius: 8, backgroundColor: c.line, justifyContent: 'flex-end' }}
            >
              <View
                style={{ height: ((r ?? 0) + '%') as `${number}%`, borderRadius: 8, backgroundColor: c.pine }}
              />
            </View>
            <Text style={s.title}>{r === null ? '—' : r + '%'}</Text>
          </View>
        ))}
      </View>
      <Text style={s.hint}>Share of ratings above Again on remaining cards. A dash means no reviews.</Text>
    </View>
  );
}
