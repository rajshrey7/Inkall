import { useState } from 'react';
import { Flip } from './Flip';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { DeckSummary } from '../../db/repositories';
import type { ReviewCard } from '../../db/repositories/review';
import { grades } from '../srs';
import { useReviewPlan, useReviewSession } from './useReview';

import { Action, Notice, f, useSkin } from '../../ui/kit';
import { StackArt } from '../../ui/StackArt';
import { Play, Plus } from 'lucide-react-native';

type PlanProps = {
  decks: DeckSummary[];
  onClose: () => void;
  create: () => void;
};
export function ReviewPlan({ decks, onClose, create }: PlanProps) {
  const { s } = useSkin();
  const { plan, error, refresh } = useReviewPlan(decks);
  const [queue, setQueue] = useState<ReviewCard[] | null>(null);
  function close() {
    setQueue(null);
    refresh();
    onClose();
  }
  if (queue) return <ReviewSession queue={queue} close={close} />;
  if (error)
    return (
      <>
        <Notice message={error} />
        <Action title="Reload review plan" onPress={refresh} />
      </>
    );
  if (!plan) return <Text style={s.hint}>Loading reviews…</Text>;
  return (
    <PlanPanel
      count={plan.due.length}
      nextDue={plan.nextDue}
      start={() => setQueue(plan.due)}
      create={create}
    />
  );
}
type PanelProps = { count: number; nextDue: number | null; start: () => void; create: () => void };
function PlanPanel({ count: n, nextDue, start, create }: PanelProps) {
  const { c, s } = useSkin();
  const title = n
    ? n + (n === 1 ? ' card ready' : ' cards ready')
    : nextDue
      ? 'All caught up'
      : 'Start a deck';
  const caption = n
    ? 'Ready when you are.'
    : nextDue
      ? 'Next check at ' + new Date(nextDue).toLocaleString()
      : 'Turn your notes into flashcards.';
  return (
    <View
      style={{
        borderRadius: 26,
        padding: 20,
        gap: 15,
        backgroundColor: c.lavender,
      }}
    >
      <View style={s.row}>
        <View style={{ flex: 1, gap: 7 }}>
          <Text style={[s.label, { color: c.pine }]}>Your review plan</Text>
          <Text style={{ fontFamily: f.title, fontSize: 27, color: c.ink }}>{title}</Text>
          <Text style={[s.hint, { color: c.muted }]}>{caption}</Text>
        </View>
        <View style={{ width: '35%' }}>
          <StackArt />
        </View>
      </View>
      <Action
        tone="primary"
        title={n ? 'Start review' : 'Create cards'}
        icon={n ? Play : Plus}
        onPress={n ? start : create}
      />
    </View>
  );
}

type Session = ReturnType<typeof useReviewSession>;

function GradingButtons({ saving, grade }: Pick<Session, 'saving' | 'grade'>) {
  const { c } = useSkin();
  const styles = makeStyles(c);
  return (
    <View style={styles.options}>
      {grades.map(({ label, rating }) => (
        <View key={label} style={styles.choice}>
          <Action
            title={label}
            disabled={saving}
            onPress={() => grade(rating)}
            tone={label === 'Again' ? 'danger' : 'soft'}
          />
        </View>
      ))}
    </View>
  );
}

function Flashcard({ session }: { session: Session }) {
  const { c } = useSkin();
  const styles = makeStyles(c);
  const { card, revealed, show, saving, grade, error } = session;
  return (
    <>
      <Text style={styles.caption}>{card.deck}</Text>
      <Flip key={card.id} shown={revealed} show={show}>
        <View style={styles.card}>
          <Text style={styles.front}>{card.front}</Text>
          {revealed && (
            <Text accessibilityLiveRegion="polite" style={styles.back}>
              {card.back}
            </Text>
          )}
        </View>
      </Flip>
      {!revealed ? (
        <Action title="Show answer" onPress={show} />
      ) : (
        <>
          <Text style={styles.caption}>How well did you remember it?</Text>
          <GradingButtons saving={saving} grade={grade} />
          {error ? (
            <Text accessibilityRole="alert" style={styles.error}>
              {error}
            </Text>
          ) : null}
        </>
      )}
    </>
  );
}

type SessionProps = { queue: ReviewCard[]; close: () => void };

function ReviewSession({ queue, close }: SessionProps) {
  const { c } = useSkin();
  const styles = makeStyles(c);
  const session = useReviewSession(queue);
  return (
    <Modal visible animationType="slide" onRequestClose={close}>
      <SafeAreaView style={styles.page}>
        <View style={styles.row}>
          <Text accessibilityRole="header" style={styles.title}>
            {session.card ? `Card ${session.index + 1} of ${queue.length}` : 'Review complete'}
          </Text>
          <Action disabled={session.saving} title={session.card ? 'End review' : 'Done'} onPress={close} />
        </View>
        <ScrollView key={session.card?.id ?? 'complete'} contentContainerStyle={styles.body}>
          {session.card ? (
            <Flashcard session={session} />
          ) : (
            <Text style={styles.front}>
              You reviewed {session.index} {session.index === 1 ? 'card' : 'cards'}.
            </Text>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const makeStyles = (c: ReturnType<typeof useSkin>['c']) =>
  StyleSheet.create({
    plan: { gap: 12, marginVertical: 8 },
    page: { flex: 1, backgroundColor: c.paper, paddingHorizontal: 22 },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 18,
    },
    title: { flex: 1, fontSize: 22, fontFamily: f.bold, color: c.ink },
    body: { gap: 18, paddingVertical: 24 },
    card: {
      backgroundColor: c.lavender,
      minHeight: 250,
      justifyContent: 'center',
      padding: 24,
      borderRadius: 26,
      gap: 24,
    },
    front: { fontSize: 28, fontFamily: f.title, color: c.ink },
    back: {
      fontSize: 19,
      lineHeight: 28,
      color: c.pine,
      borderTopWidth: 1,
      borderColor: c.line,
      paddingTop: 18,
    },
    caption: { fontSize: 16, color: c.muted },
    options: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
    choice: { flexGrow: 1, flexBasis: '45%' },
    error: { color: c.red },
  });
