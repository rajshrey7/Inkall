import { useState } from 'react';
import {
  Button,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { DeckSummary } from '../../db/repositories';
import { useDeckCards } from './useDecks';

type DetailProps = { deck: DeckSummary; close: () => void };

function cardCount(count: number) {
  return `${count} ${count === 1 ? 'card' : 'cards'}`;
}

function DeckDetail({ deck, close }: DetailProps) {
  const { items: cards, error, refresh } = useDeckCards(deck.id);
  return (
    <Modal visible onRequestClose={close} animationType="slide">
      <SafeAreaView style={styles.page}>
        <View style={styles.row}>
          <Text accessibilityRole="header" style={styles.heading}>
            {deck.name}
          </Text>
          <Button title="Close" onPress={close} color="#31584D" />
        </View>
        {error ? (
          <View>
            <Text accessibilityRole="alert">{error}</Text>
            <Button title="Try again" onPress={refresh} color="#31584D" />
          </View>
        ) : (
          <FlatList
            data={cards ?? []}
            keyExtractor={(card) => card.id}
            ListEmptyComponent={
              <Text>{cards ? 'This deck is empty.' : 'Loading cards…'}</Text>
            }
            renderItem={({ item }) => (
              <View style={styles.card}>
                <Text style={styles.question}>{item.front}</Text>
                <Text style={styles.answer}>{item.back}</Text>
              </View>
            )}
          />
        )}
      </SafeAreaView>
    </Modal>
  );
}

export function DeckList({ decks }: { decks: DeckSummary[] }) {
  const [selected, setSelected] = useState<DeckSummary | null>(null);
  if (!decks.length) {
    return (
      <Text style={styles.answer}>
        Save your first deck from the preview below.
      </Text>
    );
  }
  return (
    <View>
      {decks.map((deck) => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Open ${deck.name}, ${cardCount(deck.cardCount)}`}
          key={deck.id}
          style={styles.row}
          onPress={() => setSelected(deck)}
        >
          <Text style={styles.name}>{deck.name}</Text>
          <Text style={styles.answer}>{cardCount(deck.cardCount)} ›</Text>
        </Pressable>
      ))}
      {selected && (
        <DeckDetail deck={selected} close={() => setSelected(null)} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, paddingHorizontal: 24, backgroundColor: '#FAF8F1' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#B7C5BD',
  },
  name: { flex: 1, fontSize: 17, fontWeight: '600', color: '#31584D' },
  heading: { flex: 1, fontFamily: 'serif', fontSize: 28, color: '#182D27' },
  card: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    gap: 8,
    borderRadius: 8,
    marginTop: 12,
  },
  question: { fontSize: 17, fontWeight: '600', color: '#182D27' },
  answer: { fontSize: 16, lineHeight: 23, color: '#485B53' },
});
