import { useState } from 'react';
import { Modal, Text, View } from 'react-native';
import { ListChecks } from 'lucide-react-native';
import { Action, Field, Notice, Page, c, s } from '../../ui/kit';
import type { StoredCard } from '../../db/repositories';
import { useQuiz } from './useQuiz';
type Session = ReturnType<typeof useQuiz>;
const labels = { mcq: 'Choose the answer', tf: 'Does this answer match?', fill: 'Fill in the blank' };
function Prompt({ items, answers, answer, busy }: Session) {
  const [choice, select] = useState('');
  const q = items[answers.length];
  return (
    <View style={s.col}>
      <Text style={s.label}>{labels[q.kind]}</Text>
      <View style={s.panel}>
        <Text style={s.h2}>{q.prompt}</Text>
      </View>
      {q.options.length ? (
        q.options.map((option) => (
          <Action
            key={option}
            title={option}
            tone={choice === option ? 'primary' : 'soft'}
            onPress={() => select(option)}
          />
        ))
      ) : (
        <Field
          value={choice}
          onChangeText={select}
          accessibilityLabel="Your answer"
          placeholder="Your answer"
          autoCorrect={false}
          multiline
        />
      )}
      <Action
        title={busy ? 'Saving…' : answers.length + 1 === items.length ? 'See results' : 'Next question'}
        tone="bright"
        disabled={busy || !choice.trim()}
        onPress={() => answer(choice)}
      />
    </View>
  );
}
function Results({ summary, items, answers, applied, apply, start, close }: Session) {
  if (!summary) return null;
  return (
    <>
      <View style={[s.panel, { backgroundColor: c.mint }]}>
        <Text style={s.label}>Quiz saved</Text>
        <Text style={s.h1}>
          {summary.count} / {items.length}
        </Text>
        <Text style={s.title}>
          {summary.missed.length ? 'Review your mistakes below.' : 'Every answer correct!'}
        </Text>
        {!!summary.missed.length && (
          <Action
            disabled={applied}
            title={applied ? 'Added to review' : 'Rate missed cards Again (' + summary.missed.length + ')'}
            onPress={apply}
          />
        )}
      </View>
      <View style={s.spread}>
        <Action title="Done" onPress={close} />
        <Action title="New quiz" tone="soft" onPress={start} />
      </View>
      {items.map(
        (q, i) =>
          !summary.correct[i] && (
            <View key={i} style={s.panel}>
              <Text style={s.label}>Question {i + 1}</Text>
              <Text style={s.title}>{q.prompt}</Text>
              <Text style={s.error}>You answered “{answers[i]}”</Text>
              <Text style={s.text}>Correct answer · {q.answer}</Text>
              {q.kind !== 'mcq' && <Text style={s.hint}>{q.explanation}</Text>}
            </View>
          ),
      )}
    </>
  );
}
export function Quiz({
  cards,
  deckId,
  refresh,
}: {
  cards: StoredCard[];
  deckId: string;
  refresh: () => void;
}) {
  const quiz = useQuiz(deckId, cards, refresh);
  const { items, answers, summary, error, busy, start, close } = quiz;
  if (!items.length)
    return (
      <>
        <Action
          title={busy ? 'Cancel quiz generation' : 'Take a quiz'}
          icon={ListChecks}
          tone="soft"
          onPress={busy ? close : start}
        />
        <Notice message={error} />
      </>
    );
  return (
    <Modal visible animationType="slide" onRequestClose={close}>
      <Page modal key={answers.length}>
        <View style={s.spread}>
          <Text style={s.h2}>
            {summary ? 'Results' : 'Question ' + (answers.length + 1) + ' of ' + items.length}
          </Text>
          <Action tone="plain" title={summary ? 'Close' : 'End quiz'} onPress={close} disabled={busy} />
        </View>
        <View style={{ height: 7, borderRadius: 6, backgroundColor: c.line }}>
          <View
            style={{
              height: 7,
              borderRadius: 6,
              backgroundColor: c.pine,
              width: ((100 * answers.length) / items.length + '%') as `${number}%`,
            }}
          />
        </View>
        <Notice message={error} />
        {summary ? <Results {...quiz} /> : <Prompt {...quiz} />}
      </Page>
    </Modal>
  );
}
