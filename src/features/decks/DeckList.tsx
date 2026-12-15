import { countdown } from '../exams/calendar';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import {
  ChevronRight,
  Plus,
  Atom,
  BookOpen,
  Calculator,
  Globe,
  Code,
  Folder,
  LayoutGrid,
  List,
} from 'lucide-react-native';
import type { DeckSummary } from '../../db/repositories';
import { Action, Field, Notice, useSkin } from '../../ui/kit';
import { DeckDetail } from './DeckDetail';
import { deckService } from './index';
import { useMutation } from './useDecks';

function subject(name: string, color: string) {
  if (/math|algebra|calculus/i.test(name)) return <Calculator color={color} size={23} />;
  if (/chem|bio|physics|science/i.test(name)) return <Atom color={color} size={23} />;
  if (/code|program|java|sql|computer/i.test(name)) return <Code color={color} size={23} />;
  if (/geo|history/i.test(name)) return <Globe color={color} size={23} />;
  if (/english|language|literature/i.test(name)) return <BookOpen color={color} size={23} />;
  return <Folder color={color} size={23} />;
}
function DeckRow({ deck, open, grid }: { grid: boolean; deck: DeckSummary; open: () => void }) {
  const { c, s } = useSkin();
  const shades = [c.mint, c.lime, c.lavender, c.peach, c.sky];
  const shade = shades[deck.id.charCodeAt(0) % shades.length];
  return (
    <Pressable
      accessibilityRole="button"
      onPress={open}
      style={({ pressed }) => [
        s.panel,
        grid ? { width: '48%', backgroundColor: shade } : s.row,
        { padding: 14, opacity: pressed ? 0.7 : 1 },
      ]}
    >
      <View style={{ padding: 13, backgroundColor: shade, borderRadius: 16 }}>
        {subject(deck.name, c.ink)}
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={s.title} numberOfLines={2}>
          {deck.name}
        </Text>
        <Text style={s.hint}>
          {deck.cardCount} {deck.cardCount === 1 ? 'card' : 'cards'}
          {deck.examDate ? '  ·  ' + countdown(deck.examDate) : ''}
        </Text>
      </View>
      {!grid && <ChevronRight color={c.muted} size={20} />}
    </Pressable>
  );
}

export function NewDeck({ refresh }: { refresh: () => void }) {
  const { s } = useSkin();
  const [show, toggle] = useState(false);
  const [name, setName] = useState('');
  const { busy, error, perform, clear } = useMutation(refresh);
  function close() {
    clear();
    toggle(false);
    setName('');
  }
  if (!show) return <Action icon={Plus} title="New deck" onPress={() => toggle(true)} />;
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

export function DeckList({ decks, refresh }: { decks: DeckSummary[]; refresh: () => void }) {
  const { s } = useSkin();
  const [grid, toggle] = useState(false);
  const [id, select] = useState('');
  const selected = decks.find((deck) => deck.id === id);
  return (
    <View style={s.col}>
      {decks.length > 1 && (
        <Action
          title={grid ? 'List view' : 'Grid view'}
          icon={grid ? List : LayoutGrid}
          tone="plain"
          onPress={() => toggle(!grid)}
        />
      )}
      <View
        style={
          grid
            ? { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 }
            : s.col
        }
      >
        {decks.map((deck) => (
          <DeckRow grid={grid} deck={deck} key={deck.id} open={() => select(deck.id)} />
        ))}
      </View>
      {selected && <DeckDetail key={id} deck={selected} close={() => select('')} refresh={refresh} />}
    </View>
  );
}
