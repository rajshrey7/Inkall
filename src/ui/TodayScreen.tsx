import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import {
  ArrowRight,
  Feather,
  Flame,
  ChevronRight,
  Plus,
  Layers,
} from 'lucide-react-native';
import { DeckList } from '../features/decks/DeckList';
import { useDecks } from '../features/decks/useDecks';
import { ReviewPlan } from '../features/review/ReviewPlan';
import { useProgress } from '../features/progress/useProgress';
import { Action, c, f, Notice, Page, Section, s } from './kit';

function Daily({ today, goal }: { today: number; goal: number }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="View progress and change daily goal"
      onPress={() => router.navigate('/progress')}
      style={s.panel}
    >
      <View style={s.spread}>
        <Text style={s.title}>
          {today >= goal ? 'Goal reached!' : 'Daily goal'}
        </Text>
        <View style={s.row}>
          <Text style={s.hint}>
            {today} / {goal} reviews
          </Text>
          <ChevronRight size={17} color={c.pine} />
        </View>
      </View>
      <View style={{ backgroundColor: '#E4EDE2', height: 9, borderRadius: 5 }}>
        <View
          style={{
            width: `${Math.min(100, (100 * today) / goal)}%`,
            height: 9,
            borderRadius: 5,
            backgroundColor: '#48835A',
          }}
        />
      </View>
    </Pressable>
  );
}
function Masthead({ streak }: { streak?: number }) {
  return (
    <>
      <View style={s.spread}>
        <View style={{ ...s.row, gap: 6 }}>
          <Feather color={c.pine} size={23} />
          <Text style={{ fontFamily: f.title, fontSize: 23, color: c.pine }}>
            Inkall
          </Text>
        </View>
        {streak !== undefined && (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.navigate('/progress')}
            style={[
              s.row,
              {
                backgroundColor: '#FFEDCB',
                borderRadius: 40,
                paddingHorizontal: 13,
                paddingVertical: 8,
                gap: 5,
              },
            ]}
          >
            <Flame color="#9C4817" fill={c.gold} size={18} />
            <Text style={{ fontFamily: f.bold, color: '#743D18' }}>
              {streak} day streak
            </Text>
          </Pressable>
        )}
      </View>
      <View>
        <Text style={s.label}>
          {new Date().toLocaleDateString('en-US', {
            weekday: 'long',
            month: 'short',
            day: 'numeric',
          })}
        </Text>
        <Text style={s.h1}>Today</Text>
      </View>
    </>
  );
}
export default function TodayScreen() {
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
      {decks && (
        <ReviewPlan decks={decks} onClose={progress.refresh} create={open} />
      )}
      {progress.stats && <Daily {...progress.stats} />}
      {decks && (
        <View style={s.col}>
          <Section title="Your decks">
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
              <Action
                title="Create cards"
                icon={Plus}
                tone="soft"
                onPress={open}
              />
            </>
          ) : (
            <View style={[s.panel, s.row]}>
              <Layers size={26} color={c.pine} />
              <Text style={[s.hint, { flex: 1 }]}>
                Your first deck will appear here when you save cards.
              </Text>
            </View>
          )}
        </View>
      )}
    </Page>
  );
}
