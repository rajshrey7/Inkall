import { Cloud } from '../cloud/Cloud';
import { useState } from 'react';
import { Keyboard, Text, View } from 'react-native';
import { ArrowRight } from 'lucide-react-native';
import { Action, Field, Notice, useSkin } from '../../ui/kit';
import type { DeckSummary } from '../../db/repositories';
import { ImportBar } from '../capture/ImportBar';
import { useCapture } from '../capture/useCapture';
import { Preview } from './Preview';
import { generate } from './generate';

import type { DraftCard } from './index';

interface Props {
  decks: DeckSummary[] | null;
  refresh: () => void;
}
function useNotes(refresh: () => void) {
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
  async function preview() {
    Keyboard.dismiss();
    reset();
    const res = await generate(notes.trim(), null, new AbortController().signal);
    if (res.ok) setDraft(res.value);
    else
      warn(
        res.error.code === 'CARD_LIMIT'
          ? 'Offline batches support 40 cards. Shorten this selection.'
          : 'Try a complete sentence or term and definition pair.',
      );
  }
  return {
    error,
    notes,
    setNotes,
    capture,
    draft,
    setDraft,
    notice,
    preview,
    reset,
    saved,
    close: () => setDraft(undefined),
  };
}
type Notes = ReturnType<typeof useNotes>;
function Entry({ notes, capture, setNotes, reset }: Notes) {
  const { s } = useSkin();
  return (
    <View style={s.col}>
      <Text style={s.title}>Your notes</Text>
      <Field
        editable={!capture.busy}
        autoCorrect={false}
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
        Use sentences or term and definition pairs. Reading stays offline unless you choose cloud AI.
      </Text>
    </View>
  );
}
export function NotePreview({ decks, refresh }: Props) {
  const { s } = useSkin();
  const state = useNotes(refresh);
  const { error, capture, notes, notice, preview, draft, saved, close } = state;
  return (
    <View style={{ gap: 16 }}>
      <ImportBar capture={capture} disabled={false} />
      <Entry {...state} />
      <Cloud kind="study" value={notes} done={state.setDraft} disabled={capture.busy || !decks} />

      <Notice message={error} />
      {!!notice && (
        <Text accessibilityLiveRegion="polite" style={s.text}>
          {notice}
        </Text>
      )}
      <Action
        title="Quick cards offline"
        tone="soft"
        icon={ArrowRight}
        disabled={!notes.trim() || capture.busy || !decks}
        onPress={preview}
      />
      {draft && decks && <Preview notes={notes} {...draft} decks={decks} onSaved={saved} close={close} />}
    </View>
  );
}
