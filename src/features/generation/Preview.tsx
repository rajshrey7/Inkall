import { useState } from 'react';
import { Modal, Text, View } from 'react-native';
import { ArrowLeft, Trash2 } from 'lucide-react-native';
import { Action, Field, IconButton, Page, s } from '../../ui/kit';
import type { DeckSummary } from '../../db/repositories';
import { SaveToDeck } from '../decks/SaveToDeck';
import type { DraftCard } from './index';
type Props = {
  decks: DeckSummary[];
  cards: DraftCard[];
  close: () => void;
  onSaved: (message: string) => void;
  message: string;
};
function Draft({
  card,
  index,
  edit,
  remove,
}: {
  card: DraftCard;
  index: number;
  edit: (value: DraftCard) => void;
  remove: () => void;
}) {
  return (
    <View style={s.panel}>
      <View style={s.spread}>
        <Text style={s.label}>Card {index + 1}</Text>
        <IconButton
          title={'Remove card ' + (index + 1)}
          icon={Trash2}
          danger
          onPress={remove}
        />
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
    </View>
  );
}
export function Preview({ cards, decks, message, close, onSaved }: Props) {
  const [drafts, set] = useState(cards);
  const valid = drafts.every((d) => d.front.trim() && d.back.trim());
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
        {drafts.map((card, i) => (
          <Draft
            key={i}
            card={card}
            index={i}
            edit={(value) =>
              set((old) => old.map((item, j) => (i === j ? value : item)))
            }
            remove={() => set((old) => old.filter((_, j) => j !== i))}
          />
        ))}
        {drafts.length > 0 ? (
          <>
            <SaveToDeck
              decks={decks}
              cards={drafts}
              valid={valid}
              onSaved={onSaved}
            />
            {!valid && (
              <Text style={s.error}>Fill in both sides of every card.</Text>
            )}
          </>
        ) : (
          <Action title="Back to notes" onPress={close} />
        )}
      </Page>
    </Modal>
  );
}
