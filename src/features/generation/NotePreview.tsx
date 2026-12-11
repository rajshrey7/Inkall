import { useState } from 'react';
import { Button, StyleSheet, Text, TextInput, View } from 'react-native';
import { generateDefinitions, type DraftCard } from './index';

export function NotePreview() {
  const [notes, setNotes] = useState('');
  const [cards, setCards] = useState<DraftCard[] | null>(null);
  function edit(value: string) {
    setNotes(value);
    setCards(null);
  }
  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.heading}>
        Try your notes
      </Text>
      <Text>Enter one term and definition per line, separated by a colon.</Text>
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
        onPress={() => setCards(generateDefinitions(notes))}
      />
      {cards !== null && (
        <Text accessibilityLiveRegion="polite">
          {cards.length
            ? `${cards.length} flashcard${cards.length === 1 ? '' : 's'} in this preview`
            : 'Add a term and its definition on the same line.'}
        </Text>
      )}
      {cards?.map((card) => (
        <View key={JSON.stringify(card)} style={styles.card}>
          <Text style={styles.question}>{card.front}</Text>
          <Text>{card.back}</Text>
        </View>
      ))}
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
  question: { fontSize: 16, fontWeight: '600' },
});
