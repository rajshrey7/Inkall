import { useState } from 'react';
import {
  Button,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { DeckSummary } from '../../db/repositories';
import type { DraftCard } from '../generation';
import { useSaveCards } from './useDecks';

interface Props {
  decks: DeckSummary[];
  cards: DraftCard[];
  onSaved: (message: string) => void;
}

interface ChoiceProps {
  decks: DeckSummary[];
  selectedId?: string;
  select: (id?: string) => void;
  disabled: boolean;
}

function DeckChoices({ decks, selectedId, select, disabled }: ChoiceProps) {
  if (!decks.length) return null;
  const options = [...decks, { id: undefined, name: '+ New deck' }];
  return (
    <View style={styles.choices}>
      {options.map(({ id, name }) => (
        <Pressable
          key={id ?? 'new'}
          accessibilityRole="radio"
          accessibilityState={{ checked: id === selectedId, disabled }}
          onPress={() => select(id)}
          disabled={disabled}
          style={[styles.choice, id === selectedId && styles.selected]}
        >
          <Text style={id === selectedId ? styles.light : styles.dark}>
            {name}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

function useDestination(decks: DeckSummary[], clearError: () => void) {
  const [deckId, setDeckId] = useState<string | undefined>(decks[0]?.id);
  const [draftName, setDraftName] = useState('');
  const deck = decks.find((item) => item.id === deckId);
  const name = deck?.name ?? draftName.trim();
  const target = deck ? { deckId: deck.id } : { deckName: name };

  function select(id?: string) {
    clearError();
    setDeckId(id);
  }
  function changeName(value: string) {
    clearError();
    setDraftName(value);
  }
  return { deck, name, target, select, draftName, changeName };
}

export function SaveToDeck({ cards, decks, onSaved }: Props) {
  const { saving, save, error, clearError } = useSaveCards(onSaved);
  const choice = useDestination(decks, clearError);
  return (
    <View style={styles.form}>
      <Text style={styles.label}>
        {decks.length ? 'Choose a deck' : 'Name your first deck'}
      </Text>
      <DeckChoices
        decks={decks}
        selectedId={choice.deck?.id}
        disabled={saving}
        select={choice.select}
      />
      {!choice.deck && (
        <TextInput
          accessibilityLabel="Deck name"
          style={styles.name}
          value={choice.draftName}
          placeholder="e.g. Data structures"
          placeholderTextColor="#59665F"
          editable={!saving}
          onChangeText={choice.changeName}
        />
      )}
      {error ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      ) : null}
      <Button
        title={saving ? 'Saving…' : 'Save to deck'}
        color="#31584D"
        disabled={!choice.name || saving}
        onPress={() => save(choice.target, choice.name, cards)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 12, marginTop: 8 },
  label: { color: '#182D27', fontSize: 17, fontWeight: '600' },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: {
    maxWidth: '100%',
    paddingHorizontal: 14,
    minHeight: 46,
    justifyContent: 'center',
    borderColor: '#31584D',
    borderWidth: 1,
    borderRadius: 12,
  },
  selected: { backgroundColor: '#31584D' },
  light: { fontWeight: '600', color: '#FFFFFF' },
  dark: { color: '#31584D' },
  name: {
    fontSize: 16,
    padding: 12,
    color: '#182D27',
    borderRadius: 8,
    borderColor: '#71857B',
    borderWidth: 1,
  },
  error: { color: '#A22717' },
});
