import { Insights, Preferences } from './Insights';
import { ReminderPanel } from '../features/reminders/ReminderPanel';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Flame, Target, Pencil } from 'lucide-react-native';
import { useProgress } from '../features/progress/useProgress';
import type { summarize } from '../features/progress/calendar';
import { Action, Field, Page, Notice, Section, IconButton, useSkin } from './kit';

type Stats = ReturnType<typeof summarize>;
function Week({ week, weekTotal }: Stats) {
  const { c, s } = useSkin();
  const max = Math.max(1, ...week.map((item) => item.total));
  return (
    <View style={s.panel}>
      <Text style={s.label}>Last 7 days</Text>
      <Text style={s.h2}>
        {weekTotal} {weekTotal === 1 ? 'review' : 'reviews'}
      </Text>
      <View style={s.spread}>
        {week.map(({ date, total }, i) => (
          <View key={i} style={{ flex: 1, gap: 6, alignItems: 'center' }}>
            <Text adjustsFontSizeToFit numberOfLines={1} style={s.hint}>
              {total}
            </Text>
            <View
              style={{
                width: '70%',
                height: 96,
                borderRadius: 10,
                backgroundColor: c.paper,
                justifyContent: 'flex-end',
              }}
            >
              <View
                style={{
                  backgroundColor: i === 6 ? c.pine : '#85BD95',
                  borderRadius: 10,
                  height: total ? Math.max(5, (total * 96) / max) : 0,
                }}
              />
            </View>
            <Text style={s.hint}>{date.toLocaleDateString('en-US', { weekday: 'narrow' })}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function Goal({ stats, change }: { stats: Stats; change: (n: number) => Promise<boolean> }) {
  const { c, s } = useSkin();
  const [value, set] = useState<string>();
  return (
    <View style={s.panel}>
      <Section title="Daily goal">
        <IconButton title="Change daily goal" icon={Pencil} onPress={() => set(String(stats.goal))} />
      </Section>
      {value === undefined ? (
        <View style={s.row}>
          <Target color={c.pine} />
          <Text style={s.title}>
            {stats.today} of {stats.goal} reviews
          </Text>
        </View>
      ) : (
        <>
          <Field
            keyboardType="number-pad"
            maxLength={3}
            autoFocus
            accessibilityLabel="Reviews per day"
            value={value}
            onChangeText={set}
          />
          <View style={s.spread}>
            <Action title="Cancel" tone="plain" onPress={() => set(undefined)} />
            <Action
              title="Save goal"
              disabled={!/^[1-9]\d{0,2}$/.test(value)}
              onPress={async () => {
                if (await change(Number(value))) set(undefined);
              }}
            />
          </View>
        </>
      )}
      <Text style={s.hint}>
        Each rating counts toward your goal. Review at least once a day to keep your streak.
      </Text>
    </View>
  );
}
export default function ProgressScreen() {
  const { c, s } = useSkin();
  const { stats, change, error, refresh } = useProgress();
  return (
    <Page>
      <Text style={s.h1}>Progress</Text>
      <Notice message={error} />
      {!!error && <Action title="Retry" onPress={refresh} />}
      {stats && (
        <>
          <View style={[s.panel, s.row, { backgroundColor: c.lime }]}>
            <Flame size={28} color={c.amber} fill={c.gold} />
            <Text style={s.h2}>{stats.streak} day streak</Text>
          </View>
          <Week {...stats} />
          <Insights {...stats} />
          <Goal stats={stats} change={change} />
          <Preferences />
          <ReminderPanel />
        </>
      )}
    </Page>
  );
}
