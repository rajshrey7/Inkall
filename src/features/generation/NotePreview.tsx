import { ImportBar } from '../capture/ImportBar';
import { useCapture } from '../capture/useCapture';
import { useState } from 'react';
import { Button, StyleSheet, Text, TextInput, View } from 'react-native';
import type { DeckSummary } from '../../db/repositories';
import { SaveToDeck } from '../decks/SaveToDeck';
import { generateDefinitions, type DraftCard } from './index';

interface Props {
  decks: DeckSummary[] | null;
  refresh: () => void;
}

function PreviewCards({ cards }: { cards: DraftCard[] }) {
  return (
    <>
      <Text accessibilityLiveRegion="polite" style={styles.body}>
        {cards.length
          ? `${cards.length} flashcard${cards.length === 1 ? '' : 's'} in this preview`
          : 'Add a term and its definition on the same line.'}
      </Text>
      {cards.map((card) => (
        <View key={JSON.stringify(card)} style={styles.card}>
          <Text style={styles.question}>{card.front}</Text>
          <Text style={styles.body}>{card.back}</Text>
        </View>
      ))}
    </>
  );
}

interface NoteInputProps {
  notes: string;
  edit: (value: string) => void;
  preview: () => void;
}

function NoteInput({ notes, edit, preview }: NoteInputProps) {
  return (
    <>
      <Text accessibilityRole="header" style={styles.heading}>
        Add notes
      </Text>
      <Text style={styles.body}>
        Enter one term and definition per line, separated by a colon.
      </Text>
      <TextInput
        accessibilityLabel="Note text"
        multiline
        value={notes}
        onChangeText={edit}
        placeholder="Stack: A collection where the last item added is removed first."
        placeholderTextColor="#59665F"
        style={styles.input}
      />
      <Button
        title="Preview flashcards"
        color="#31584D"
        disabled={!notes.trim()}
        onPress={preview}
      />
    </>
  );
}

export function NotePreview({ decks, refresh }: Props) {
  const [notes, setNotes] = useState('');
  const [cards, setCards] = useState<DraftCard[] | null>(null);
  const [notice, setNotice] = useState('');
  const capture = useCapture((text) =>
    edit([notes, text].filter(Boolean).join('\n')),
  );
  function edit(value: string) {
    setNotes(value);
    setCards(null);
    setNotice('');
  }
  function saved(message: string) {
    setCards(null);
    setNotice(message);
    refresh();
  }
  function preview() {
    setNotice('');
    setCards(generateDefinitions(notes));
  }
  return (
    <View style={styles.section}>
      <ImportBar capture={capture} disabled={false} />
      <NoteInput notes={notes} edit={edit} preview={preview} />
      {notice ? (
        <Text accessibilityLiveRegion="polite" style={styles.question}>
          {notice}
        </Text>
      ) : null}
      {cards && <PreviewCards cards={cards} />}
      {cards && cards.length > 0 && decks && (
        <SaveToDeck cards={cards} decks={decks} onSaved={saved} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 12 },
  heading: { fontSize: 20, fontWeight: '600', color: '#182D27' },
  input: {
    minHeight: 100,
    borderWidth: 1,
    borderColor: '#71857B',
    borderRadius: 8,
    padding: 12,
    textAlignVertical: 'top',
    color: '#182D27',
  },
  card: { backgroundColor: '#FFFFFF', padding: 16, gap: 8, borderRadius: 8 },
  body: { fontSize: 16, lineHeight: 22, color: '#485B53' },
  question: { fontSize: 16, fontWeight: '600', color: '#31584D' },
});
