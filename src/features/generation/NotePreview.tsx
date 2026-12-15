import { Cloud } from '../cloud/Cloud';
import { useState } from 'react';
import { Keyboard, Text, View } from 'react-native';
import { ArrowRight } from 'lucide-react-native';
import { Action, Field, Notice, s } from '../../ui/kit';
import type { DeckSummary } from '../../db/repositories';
import { ImportBar } from '../capture/ImportBar';
import { useCapture } from '../capture/useCapture';
import { Preview } from './Preview';
import { useModel } from '../models/useModel';
import { ModelPanel } from '../models/ModelPanel';
import type { DraftCard } from './index';

interface Props {
  decks: DeckSummary[] | null;
  refresh: () => void;
}
function useNotes(refresh: () => void) {
  const [notes, setNotes] = useState('');
  const [draft, setDraft] = useState<{ cards: DraftCard[]; message: string }>();
  const ai = useModel();
  const [notice, notify] = useState('');
  function reset() {
    ai.clear();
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
    void ai.preview(notes.trim(), setDraft);
  }
  return {
    ai,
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
function Entry({ notes, ai, setNotes, reset }: Notes) {
  return (
    <View style={s.col}>
      <Text style={s.title}>Your notes</Text>
      <Field
        editable={!ai.running}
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
  const state = useNotes(refresh);
  const { ai, capture, notes, notice, preview, draft, saved, close } = state;
  return (
    <View style={{ gap: 16 }}>
      <ImportBar capture={capture} disabled={ai.busy} />
      <Entry {...state} />
      <Cloud kind="study" value={notes} done={state.setDraft} disabled={ai.busy || capture.busy || !decks} />
      <ModelPanel ai={ai} disabled={capture.busy} />
      <Notice message={ai.error} />
      {!!notice && (
        <Text accessibilityLiveRegion="polite" style={s.text}>
          {notice}
        </Text>
      )}
      {ai.running ? (
        <Action title="Generating… Tap to cancel" tone="soft" onPress={ai.cancel} />
      ) : (
        <Action
          title={ai.enabled ? 'Generate with AI' : 'Preview quick cards'}
          icon={ArrowRight}
          disabled={!notes.trim() || ai.busy || capture.busy || !decks}
          onPress={preview}
        />
      )}
      {draft && decks && <Preview notes={notes} {...draft} decks={decks} onSaved={saved} close={close} />}
    </View>
  );
}
