import { useMemo, useState } from 'react';
import { Modal, Text, View } from 'react-native';
import { ArrowLeft, Trash2 } from 'lucide-react-native';
import { Action, Field, IconButton, Page, useSkin } from '../../ui/kit';
import type { DeckSummary } from '../../db/repositories';
import { SaveToDeck } from '../decks/SaveToDeck';
import type { DraftCard } from './index';
import { facts } from './facts';
import { previewDraft, swapWording, type PreviewDraft } from './alternatives';
type Props = {
  notes: string;
  decks: DeckSummary[];
  cards: DraftCard[];
  close: () => void;
  onSaved: (message: string) => void;
  message: string;
};
type DraftProps = {
  card: DraftCard;
  index: number;
  edit: (value: DraftCard) => void;
  remove: () => void;
  quote?: string;
  swap?: () => void;
};
function Draft({ card, index, edit, remove, quote, swap }: DraftProps) {
  const { s } = useSkin();
  return (
    <View style={s.panel}>
      <View style={s.spread}>
        <Text style={s.label}>Card {index + 1}</Text>
        <IconButton title={'Remove card ' + (index + 1)} icon={Trash2} danger onPress={remove} />
      </View>
      <Field
        multiline
        value={card.front}
        accessibilityLabel={'Question ' + (index + 1)}
        placeholder="Question"
        onChangeText={(front) => edit({ ...card, front })}
      />
      <Field
        multiline
        value={card.back}
        accessibilityLabel={'Answer ' + (index + 1)}
        placeholder="Answer"
        onChangeText={(back) => edit({ ...card, back })}
      />
      {swap && (
        <Action
          tone="soft"
          title={card.front.includes('_____') ? 'Use question' : 'Use original wording with a blank'}
          onPress={swap}
        />
      )}
      {!!quote && <Text style={s.hint}>From your notes · {quote}</Text>}
    </View>
  );
}
function Drafts({
  drafts,
  set,
}: {
  drafts: PreviewDraft[];
  set: React.Dispatch<React.SetStateAction<PreviewDraft[]>>;
}) {
  return (
    <>
      {drafts.map(({ card, quote, alternate }, i) => (
        <Draft
          key={i}
          card={card}
          quote={quote}
          swap={
            alternate
              ? () => set((old) => old.map((item, j) => (i === j ? swapWording(item) : item)))
              : undefined
          }
          index={i}
          edit={(value) =>
            set((old) =>
              old.map((item, j) => (i === j ? { ...item, card: value, alternate: undefined } : item)),
            )
          }
          remove={() => set((old) => old.filter((_, j) => j !== i))}
        />
      ))}
    </>
  );
}
export function Preview({ notes, cards, decks, message, close, onSaved }: Props) {
  const { s } = useSkin();
  const [drafts, set] = useState(() => {
    const source = facts(notes);
    return cards.map((card) => previewDraft(card, source));
  });
  const values = useMemo(() => drafts.map((d) => d.card), [drafts]);
  const valid = values.every((d) => d.front.trim() && d.back.trim());
  return (
    <Modal visible onRequestClose={close} animationType="slide">
      <Page modal>
        <View style={s.row}>
          <IconButton title="Back to notes" icon={ArrowLeft} onPress={close} />
          <Text style={s.h2}>
            Review {drafts.length} {drafts.length === 1 ? 'card' : 'cards'}
          </Text>
        </View>
        <Text style={s.hint}>{message} Edit either side before saving.</Text>
        <Drafts drafts={drafts} set={set} />
        {drafts.length > 0 ? (
          <>
            <SaveToDeck decks={decks} cards={values} valid={valid} onSaved={onSaved} />
            {!valid && <Text style={s.error}>Fill in both sides of every card.</Text>}
          </>
        ) : (
          <Action title="Back to notes" onPress={close} />
        )}
      </Page>
    </Modal>
  );
}
