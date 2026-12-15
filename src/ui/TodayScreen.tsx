import { useContext } from 'react';
import Svg, { Circle } from 'react-native-svg';
import { NextExam } from '../features/exams/Exam';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import {
  ArrowRight,
  Feather,
  Flame,
  ChevronRight,
  Plus,
  Layers,
  CalendarDays,
  ListChecks,
} from 'lucide-react-native';
import { DeckList } from '../features/decks/DeckList';
import { useDecks } from '../features/decks/useDecks';
import { ReviewPlan } from '../features/review/ReviewPlan';
import { useProgress } from '../features/progress/useProgress';
import { Theme, Action, f, Notice, Page, Section, useSkin } from './kit';

type Stats = NonNullable<ReturnType<typeof useProgress>['stats']>;
function Daily({ today, goal, week, weekTotal }: Stats) {
  const { c, s } = useSkin();
  const peak = Math.max(1, ...week.map((d) => d.total));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        'Daily goal ' + today + ' of ' + goal + '. ' + weekTotal + ' reviews in seven days. Open progress.'
      }
      onPress={() => router.navigate('/progress')}
      style={s.panel}
    >
      <View style={s.spread}>
        <Svg width={50} height={50}>
          <Circle cx={25} cy={25} r={20} stroke={c.line} strokeWidth={6} fill="none" />
          <Circle
            cx={25}
            cy={25}
            r={20}
            stroke={c.pine}
            strokeWidth={6}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={[126, 126]}
            strokeDashoffset={126 * (1 - Math.min(1, today / goal))}
            transform="rotate(-90 25 25)"
          />
        </Svg>
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={s.label}>Daily goal</Text>
          <Text style={s.h2}>
            {today} / {goal}
          </Text>
          <Text style={s.hint}>{today >= goal ? 'Goal reached' : goal - today + ' reviews left'}</Text>
        </View>
        <View style={{ flex: 1, gap: 6 }}>
          <View style={[s.row, { alignItems: 'flex-end', gap: 5 }]}>
            {week.map(({ date, total }, i) => (
              <View key={date.getTime()} style={{ flex: 1, alignItems: 'center', gap: 3 }}>
                <View
                  style={{
                    backgroundColor: total ? (i === 6 ? c.amber : c.pine) : c.line,
                    width: '85%',
                    height: 4 + (32 * total) / peak,
                    borderRadius: 4,
                  }}
                />
                <Text style={[s.hint, { fontSize: 11 }]}>{'SMTWTFS'[date.getDay()]}</Text>
              </View>
            ))}
          </View>
          <Text style={[s.hint, { textAlign: 'right' }]}>{weekTotal} in 7 days</Text>
        </View>
        <ChevronRight size={16} color={c.pine} />
      </View>
      <View style={{ backgroundColor: c.line, height: 7, borderRadius: 8 }}>
        <View
          style={{
            height: 7,
            borderRadius: 8,
            backgroundColor: c.pine,
            width: (Math.min(100, (today * 100) / goal) + '%') as `${number}%`,
          }}
        />
      </View>
    </Pressable>
  );
}
function Shortcuts() {
  const { c, s } = useSkin();
  const links = [
    ['Create', Plus, '/create', c.mint],
    ['Practice', ListChecks, '/decks', c.peach],
    ['Plan', CalendarDays, '/plan', c.sky],
  ] as const;
  return (
    <View style={s.row}>
      {links.map(([label, Icon, path, color]) => (
        <Pressable
          key={label}
          accessibilityRole="button"
          onPress={() => router.navigate(path)}
          style={({ pressed }) => ({
            flex: 1,
            alignItems: 'center',
            gap: 7,
            backgroundColor: color,
            borderRadius: 18,
            paddingVertical: 14,
            opacity: pressed ? 0.7 : 1,
          })}
        >
          <Icon color={c.ink} size={21} />
          <Text style={{ fontFamily: f.bold, color: c.ink }}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}
function Streak({ streak }: { streak: number }) {
  const { c, s } = useSkin();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.navigate('/progress')}
      style={[
        s.row,
        {
          backgroundColor: c.lime,
          borderRadius: 40,
          paddingHorizontal: 13,
          paddingVertical: 8,
          gap: 5,
        },
      ]}
    >
      <Flame color={c.amber} fill={c.gold} size={18} />
      <Text style={{ fontFamily: f.bold, color: c.amber }}>{streak} day streak</Text>
    </Pressable>
  );
}
function Masthead({ streak }: { streak?: number }) {
  const { c, s } = useSkin();
  const { name } = useContext(Theme);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  return (
    <>
      <View style={s.spread}>
        <View style={{ ...s.row, gap: 6 }}>
          <Feather color={c.pine} size={23} />
          <Text style={{ fontFamily: f.title, fontSize: 23, color: c.pine }}>Inkall</Text>
        </View>
        {streak !== undefined && <Streak streak={streak} />}
      </View>
      <View>
        <Text style={s.label}>
          {new Date().toLocaleDateString('en-US', {
            weekday: 'long',
            month: 'short',
            day: 'numeric',
          })}
        </Text>
        <Text style={s.h1}>
          {greeting}
          {name ? ', ' + name : ''}
        </Text>
      </View>
    </>
  );
}
export default function TodayScreen() {
  const { c, s } = useSkin();
  const { items: decks, error, refresh } = useDecks();
  const progress = useProgress();
  const open = () => router.navigate('/create');
  return (
    <Page>
      <Masthead streak={progress.stats?.streak} />

      <Notice message={error || progress.error} />
      {!!(error || progress.error) && (
        <Action
          title="Retry"
          onPress={() => {
            refresh();
            void progress.refresh();
          }}
        />
      )}
      {decks && <ReviewPlan decks={decks} onClose={progress.refresh} create={open} />}
      <Shortcuts />
      {decks && <NextExam decks={decks} />}
      {progress.stats && <Daily {...progress.stats} />}
      {decks && (
        <View style={s.col}>
          <Section title={decks.length + ' decks · ' + decks.reduce((n, d) => n + d.cardCount, 0) + ' cards'}>
            <Action
              title="View all"
              tone="plain"
              icon={ArrowRight}
              onPress={() => router.navigate('/decks')}
            />
          </Section>
          {decks.length ? (
            <>
              <DeckList refresh={refresh} decks={decks.slice(0, 3)} />
            </>
          ) : (
            <View style={[s.panel, s.row]}>
              <Layers size={26} color={c.pine} />
              <Text style={[s.hint, { flex: 1 }]}>Your first deck will appear here when you save cards.</Text>
            </View>
          )}
        </View>
      )}
    </Page>
  );
}
