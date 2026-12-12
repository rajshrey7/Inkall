import { useState } from 'react';
import { Keyboard, Text, View } from 'react-native';
import { ArrowRight } from 'lucide-react-native';
import { Action, Field, Notice, s } from '../../ui/kit';
import type { DeckSummary } from '../../db/repositories';
import { ImportBar } from '../capture/ImportBar';
import { useCapture } from '../capture/useCapture';
import { Preview } from './Preview';
import { fromNotes } from './rules';
import type { DraftCard } from './index';

interface Props {
  decks: DeckSummary[] | null;
  refresh: () => void;
}
export function NotePreview({ decks, refresh }: Props) {
  const [notes, setNotes] = useState('');
  const [draft, setDraft] = useState<{ cards: DraftCard[]; message: string }>();
  const [error, warn] = useState('');
  const [notice, notify] = useState('');
  function reset() {
    warn('');
    notify('');
  }
  const capture = useCapture((text) => {
    reset();
    setNotes((old) => [old.trim(), text].filter(Boolean).join('\n'));
    notify('Text added. Check it for recognition mistakes.');
  });
  function saved(message: string) {
    setDraft(undefined);
    setNotes('');
    notify(message);
    refresh();
  }
  function preview() {
    Keyboard.dismiss();
    reset();
    const cards = fromNotes(notes);
    if (!cards.length)
      return warn(
        'Try a complete sentence or a term followed by a colon and its meaning.',
      );
    if (cards.length > 40)
      return warn(
        'Preview up to 40 cards at a time. Split your notes into smaller sections.',
      );
    setDraft({ cards, message: 'Generated from your notes.' });
  }
  return (
    <View style={{ gap: 16 }}>
      <ImportBar capture={capture} disabled={false} />
      <View style={s.col}>
        <Text style={s.title}>Your notes</Text>
        <Field
          multiline
          accessibilityLabel="Your notes"
          placeholder="Paste a paragraph or type a fact, like “Plants use sunlight to make food.”"
          style={{ minHeight: 158, maxHeight: 300, lineHeight: 24 }}
          value={notes}
          onChangeText={(text) => {
            reset();
            setNotes(text);
          }}
        />
        <Text style={s.hint}>
          Use sentences or term and definition pairs. Images and PDFs are read
          on this device.
        </Text>
      </View>
      <Notice message={error} />
      {!!notice && (
        <Text accessibilityLiveRegion="polite" style={s.text}>
          {notice}
        </Text>
      )}
      <Action
        title="Preview cards"
        icon={ArrowRight}
        disabled={!notes.trim() || capture.busy || !decks}
        onPress={preview}
      />
      {draft && decks && (
        <Preview
          {...draft}
          decks={decks}
          onSaved={saved}
          close={() => setDraft(undefined)}
        />
      )}
    </View>
  );
}
