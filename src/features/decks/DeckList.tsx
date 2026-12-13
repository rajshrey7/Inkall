import { countdown } from '../exams/calendar';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ChevronRight, Layers, Plus } from 'lucide-react-native';
import type { DeckSummary } from '../../db/repositories';
import { Action, Field, Notice, c, s } from '../../ui/kit';
import { DeckDetail } from './DeckDetail';
import { deckService } from './index';
import { useMutation } from './useDecks';

const shades = [c.mint, '#FBEAC7', '#E7E3FA', '#F9DFD2', '#DCECF5'];
function DeckRow({ deck, open }: { deck: DeckSummary; open: () => void }) {
  const shade = shades[deck.id.charCodeAt(0) % shades.length];
  return (
    <Pressable
      accessibilityRole="button"
      onPress={open}
      style={({ pressed }) => [
        s.panel,
        s.row,
        { padding: 14, opacity: pressed ? 0.7 : 1 },
      ]}
    >
      <View style={{ padding: 13, backgroundColor: shade, borderRadius: 16 }}>
        <Layers color={c.ink} size={23} />
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={s.title} numberOfLines={2}>
          {deck.name}
        </Text>
        <Text style={s.hint}>
          {deck.cardCount} {deck.cardCount === 1 ? 'card' : 'cards'}
          {deck.examDate ? "  ·  " + countdown(deck.examDate) : ""}
        </Text>
      </View>
      <ChevronRight color={c.muted} size={20} />
    </Pressable>
  );
}

export function NewDeck({ refresh }: { refresh: () => void }) {
  const [show, toggle] = useState(false);
  const [name, setName] = useState('');
  const { busy, error, perform, clear } = useMutation(refresh);
  function close() {
    clear();
    toggle(false);
    setName('');
  }
  if (!show)
    return <Action icon={Plus} title="New deck" onPress={() => toggle(true)} />;
  return (
    <View style={s.panel}>
      <Text style={s.title}>New deck</Text>
      <Field
        autoFocus
        accessibilityLabel="New deck name"
        placeholder="Deck name"
        value={name}
        onChangeText={setName}
      />
      <Notice message={error} />
      <View style={s.spread}>
        <Action title="Cancel" tone="plain" disabled={busy} onPress={close} />
        <Action
          title="Create deck"
          disabled={busy || !name.trim()}
          onPress={() => perform(() => deckService.create(name), close)}
        />
      </View>
    </View>
  );
}

export function DeckList({
  decks,
  refresh,
}: {
  decks: DeckSummary[];
  refresh: () => void;
}) {
  const [id, select] = useState('');
  const selected = decks.find((deck) => deck.id === id);
  return (
    <View style={s.col}>
      {decks.map((deck) => (
        <DeckRow deck={deck} key={deck.id} open={() => select(deck.id)} />
      ))}
      {selected && (
        <DeckDetail
          key={id}
          deck={selected}
          close={() => select('')}
          refresh={refresh}
        />
      )}
    </View>
  );
}
