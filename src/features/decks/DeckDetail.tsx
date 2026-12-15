import { BackupAction } from '../backup/BackupAction';
import { ExamPicker } from '../exams/Exam';
import { Quiz } from '../quiz/Quiz';
import { useState } from 'react';
import { Alert, FlatList, Modal, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Pencil, Trash2, Plus } from 'lucide-react-native';
import { Action, Field, IconButton, Notice, useSkin } from '../../ui/kit';
import type { DeckSummary, StoredCard } from '../../db/repositories';
import { deckService } from './index';
import { useDeckCards, useMutation } from './useDecks';

type Props = { deck: DeckSummary; close: () => void; refresh: () => void };
type Mutation = ReturnType<typeof useMutation>;
function confirmRemoval(name: string, detail: string, remove: () => void) {
  Alert.alert('Delete ' + name + '?', detail + ' This cannot be undone.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: remove },
  ]);
}
function HeaderActions({
  close,
  rename,
  remove,
}: {
  close: () => void;
  rename: () => void;
  remove: () => void;
}) {
  const { s } = useSkin();
  return (
    <View style={s.spread}>
      <IconButton title="Back to decks" icon={ArrowLeft} onPress={close} />
      <View style={s.row}>
        <IconButton title="Rename deck" icon={Pencil} onPress={rename} />
        <IconButton title="Delete deck" danger icon={Trash2} onPress={remove} />
      </View>
    </View>
  );
}
function DeckHeader({ deck, close, change }: { deck: DeckSummary; close: () => void; change: Mutation }) {
  const { s } = useSkin();
  const [rename, setRename] = useState(false);
  const [name, setName] = useState(deck.name);
  function reset() {
    change.clear();
    setRename(false);
    setName(deck.name);
  }
  function remove() {
    confirmRemoval(deck.name, 'All cards and their schedules will be removed.', () =>
      change.perform(() => deckService.removeDeck(deck.id), close),
    );
  }
  return (
    <View style={s.col}>
      <HeaderActions close={close} rename={() => setRename(true)} remove={remove} />
      {rename ? (
        <>
          <Field autoFocus value={name} accessibilityLabel="Deck name" onChangeText={setName} />
          <View style={s.spread}>
            <Action title="Cancel" onPress={reset} tone="plain" />
            <Action
              title="Rename"
              disabled={change.busy || !name.trim()}
              onPress={() =>
                change.perform(
                  () => deckService.rename(deck.id, name),
                  () => setRename(false),
                )
              }
            />
          </View>
        </>
      ) : (
        <Text style={s.h1}>{deck.name}</Text>
      )}
      <Notice message={change.error} />
    </View>
  );
}

function Editor({ deck, card, close, refresh }: Props & { card?: StoredCard }) {
  const { s } = useSkin();
  const [front, setFront] = useState(card?.front ?? '');
  const [back, setBack] = useState(card?.back ?? '');
  const change = useMutation(refresh);
  function save() {
    if (card) return change.perform(() => deckService.editCard(card.id, { front, back }), close);
    return change.perform(() => deckService.add(deck.id, front.trim(), back.trim()), close);
  }
  return (
    <View style={s.panel}>
      <Text style={s.h2}>{card ? 'Edit card' : 'Add card'}</Text>
      <Field
        multiline
        accessibilityLabel="Question"
        placeholder="Question"
        value={front}
        onChangeText={setFront}
      />
      <Field multiline accessibilityLabel="Answer" placeholder="Answer" value={back} onChangeText={setBack} />
      <Notice message={change.error} />
      <View style={s.spread}>
        <Action title="Cancel" tone="plain" onPress={close} />
        <Action title="Save card" disabled={change.busy || !front.trim() || !back.trim()} onPress={save} />
      </View>
    </View>
  );
}

function CardRow({ card, edit, refresh }: { card: StoredCard; edit: () => void; refresh: () => void }) {
  const { s } = useSkin();
  const change = useMutation(refresh);
  function remove() {
    confirmRemoval('this card', 'Its review schedule will also be removed.', () =>
      change.perform(() => deckService.removeCard(card.id)),
    );
  }
  return (
    <View style={s.panel}>
      <View style={s.row}>
        <Text style={[s.title, { flex: 1 }]}>{card.front}</Text>
        <IconButton title="Edit card" icon={Pencil} onPress={edit} />
        <IconButton title="Delete card" icon={Trash2} danger onPress={remove} />
      </View>
      <Text style={s.text}>{card.back}</Text>
      <Notice message={change.error} />
    </View>
  );
}

function useDetail({ deck, close, refresh }: Props) {
  const cards = useDeckCards(deck.id);
  const [editing, setEditing] = useState<StoredCard | null | undefined>();
  const [query, search] = useState('');
  const change = useMutation(refresh);
  function reload() {
    cards.refresh();
    refresh();
  }
  function back() {
    if (editing !== undefined) setEditing(undefined);
    else close();
  }
  const filtered = cards.items?.filter((card) =>
    [card.front, card.back].some((side) => side.toLowerCase().includes(query.trim().toLowerCase())),
  );

  return { editing, back, reload, cards, deck, query, search, filtered, setEditing, change };
}
function CardHeader({
  editing,
  deck,
  reload,
  back,
  change,
  search,
  setEditing,
  cards,
  query,
}: ReturnType<typeof useDetail>) {
  const { s } = useSkin();
  return editing !== undefined ? (
    <Editor deck={deck} card={editing ?? undefined} refresh={reload} close={back} />
  ) : (
    <View style={s.col}>
      <DeckHeader deck={deck} close={back} change={change} />
      <View style={[s.row, { flexWrap: 'wrap' }]}>
        <View style={{ flexGrow: 1, flexBasis: 160 }}>
          <ExamPicker deck={deck} change={change} />
        </View>
        <BackupAction deckId={deck.id} />
      </View>
      {!!cards.items?.length && <Quiz deckId={deck.id} cards={cards.items} refresh={reload} />}
      <Action
        title="Add card"
        icon={Plus}
        onPress={() => {
          search('');
          setEditing(null);
        }}
      />
      {!!cards.items?.length && (
        <Field
          accessibilityLabel="Search cards"
          placeholder="Search cards"
          value={query}
          onChangeText={search}
        />
      )}
      <Notice message={cards.error} />
      {!!cards.error && <Action title="Try again" onPress={cards.refresh} />}
    </View>
  );
}
export function DeckDetail(props: Props) {
  const { s } = useSkin();
  const state = useDetail(props);
  const { editing, back, reload, cards, query, filtered, setEditing } = state;
  return (
    <Modal visible onRequestClose={back} animationType="slide">
      <SafeAreaView style={s.page}>
        <FlatList
          data={editing === undefined ? filtered : []}
          key={editing?.id ?? (editing === null ? 'add' : 'browse')}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={s.body}
          keyExtractor={(card) => card.id}
          ListHeaderComponent={<CardHeader {...state} />}
          ListEmptyComponent={
            editing === undefined && !cards.error ? (
              <Text style={s.hint}>
                {!cards.items
                  ? 'Loading…'
                  : query
                    ? 'No matching cards.'
                    : 'Add your first card to start studying.'}
              </Text>
            ) : undefined
          }
          renderItem={({ item }) => <CardRow card={item} edit={() => setEditing(item)} refresh={reload} />}
        />
      </SafeAreaView>
    </Modal>
  );
}
