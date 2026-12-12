import { useState } from 'react';
import {
  Button,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { DeckSummary } from '../../db/repositories';
import type { ReviewCard } from '../../db/repositories/review';
import { grades } from '../srs';
import { useReviewPlan, useReviewSession } from './useReview';

export function ReviewPlan({ decks }: { decks: DeckSummary[] }) {
  const { plan, error, refresh } = useReviewPlan(decks);
  const [queue, setQueue] = useState<ReviewCard[] | null>(null);
  function close() {
    setQueue(null);
    refresh();
  }
  if (queue) return <ReviewSession queue={queue} close={close} />;
  if (error)
    return (
      <View>
        <Text accessibilityRole="alert">{error}</Text>
        <Button title="Reload review plan" onPress={refresh} />
      </View>
    );
  if (!plan) return <Text>Loading reviews…</Text>;
  if (!plan.due.length)
    return (
      <Text style={styles.caption}>
        {plan.nextDue
          ? `Next review: ${new Date(plan.nextDue).toLocaleString()}`
          : 'No cards due.'}
      </Text>
    );
  return (
    <View style={styles.plan}>
      <Text style={styles.caption}>
        {plan.due.length} {plan.due.length === 1 ? 'card' : 'cards'} due now
      </Text>
      <Button
        title="Start review"
        color="#31584D"
        onPress={() => setQueue(plan.due)}
      />
    </View>
  );
}

type Session = ReturnType<typeof useReviewSession>;

function GradingButtons({ saving, grade }: Pick<Session, 'saving' | 'grade'>) {
  return (
    <View style={styles.options}>
      {grades.map(({ label, rating }) => (
        <View key={label} style={styles.choice}>
          <Button
            title={label}
            disabled={saving}
            onPress={() => grade(rating)}
            color={label === 'Again' ? '#993B28' : '#31584D'}
          />
        </View>
      ))}
    </View>
  );
}

function Flashcard({ session }: { session: Session }) {
  const { card, revealed, show, saving, grade, error } = session;
  return (
    <>
      <Text style={styles.caption}>{card.deck}</Text>
      <View style={styles.card}>
        <Text style={styles.front}>{card.front}</Text>
        {revealed && (
          <Text accessibilityLiveRegion="polite" style={styles.back}>
            {card.back}
          </Text>
        )}
      </View>
      {!revealed ? (
        <Button color="#31584D" title="Show answer" onPress={show} />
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
  const session = useReviewSession(queue);
  return (
    <Modal visible animationType="slide" onRequestClose={close}>
      <SafeAreaView style={styles.page}>
        <View style={styles.row}>
          <Text accessibilityRole="header" style={styles.title}>
            {session.card
              ? `Card ${session.index + 1} of ${queue.length}`
              : 'Review complete'}
          </Text>
          <Button
            color="#31584D"
            disabled={session.saving}
            title={session.card ? 'End review' : 'Done'}
            onPress={close}
          />
        </View>
        <ScrollView
          key={session.card?.id ?? 'complete'}
          contentContainerStyle={styles.body}
        >
          {session.card ? (
            <Flashcard session={session} />
          ) : (
            <Text style={styles.front}>
              You reviewed {session.index}{' '}
              {session.index === 1 ? 'card' : 'cards'}.
            </Text>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  plan: { gap: 12, marginVertical: 8 },
  page: { flex: 1, backgroundColor: '#FAF8F1', paddingHorizontal: 22 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 18,
  },
  title: { flex: 1, fontSize: 22, fontWeight: '600', color: '#182D27' },
  body: { gap: 18, paddingVertical: 24 },
  card: { backgroundColor: '#FFFFFF', padding: 24, borderRadius: 16, gap: 24 },
  front: { fontSize: 28, fontFamily: 'serif', color: '#182D27' },
  back: {
    fontSize: 19,
    lineHeight: 28,
    color: '#31584D',
    borderTopWidth: 1,
    borderColor: '#D1DDD6',
    paddingTop: 18,
  },
  caption: { fontSize: 16, color: '#485B53' },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  choice: { flexGrow: 1, flexBasis: '45%' },
  error: { color: '#993B28' },
});
