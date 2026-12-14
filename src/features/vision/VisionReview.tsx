import { useState } from 'react';
import { Alert, Modal, ActivityIndicator, Image, Text, View, ScrollView } from 'react-native';
import { Action, Field, Page, Section, c, s } from '../../ui/kit';
import { Crop } from './Crop';
import { confirmed, editLine, type Line } from './service';
import { suggestions } from './spelling';
import { useVision } from './useVision';

type Props = { preview: string; back: () => void; accept: (text: string) => void };
type State = ReturnType<typeof useVision>;
function Setup({ state, preview }: { state: State; preview: string }) {
  if (!state.available)
    return <Text style={s.hint}>Install the updated Android APK to use this reader.</Text>;
  if (state.status)
    return (
      <View style={s.panel}>
        <ActivityIndicator color={c.pine} />
        <Text accessibilityLiveRegion="polite" style={s.text}>
          {state.status}
        </Text>
        <Action title="Stop" tone="soft" onPress={state.stop} />
      </View>
    );
  return (
    <>
      {!!state.error && <Text style={s.error}>{state.error}</Text>}
      {state.ready ? (
        <>
          <Crop preview={preview} read={state.read} />
          <Action tone="plain" title="Remove reader · 7.9 MB" onPress={state.remove} />
        </>
      ) : (
        <View style={s.panel}>
          <Text style={s.title}>English handwriting · Experimental</Text>
          <Text style={s.text}>
            Inkall checks two views of each line. Compare the readings with your photo before adding them to
            notes.
          </Text>
          <Text style={s.hint}>
            The one-time download comes from Hugging Face. Your page stays on this phone. Reading works
            offline after setup.
          </Text>
          <Action title="Download reader · 7.9 MB" onPress={state.install} />
        </View>
      )}
    </>
  );
}

type Editor = { row: Line; update: (row: Line) => void };
function Alternatives({ row, update, rows }: Editor & { rows: Line[] }) {
  const hints = suggestions(row.text, rows);
  return (
    <>
      {!!hints.length && <Text style={s.label}>From lines you checked</Text>}
      {hints.map((h) => (
        <Action
          key={h.word}
          title={h.word + ' → ' + h.replacement}
          tone="soft"
          onPress={() => update(editLine(row, h.text))}
        />
      ))}
      {!!row.alternative && (
        <View style={s.col}>
          <Text style={s.label}>Other reading</Text>
          <Text selectable style={s.text}>
            {row.alternative}
          </Text>
          <Action
            tone="soft"
            title="Swap readings"
            onPress={() => update({ ...editLine(row, row.alternative), alternative: row.text })}
          />
        </View>
      )}
    </>
  );
}
function Compare({ row, update, rows }: Editor & { rows: Line[] }) {
  const [large, zoom] = useState(false);
  const numbers = /[0-9%]/.test(row.text + row.alternative);
  return (
    <View style={s.panel}>
      <ScrollView horizontal contentContainerStyle={{ flexGrow: 1 }}>
        <Image
          accessibilityLabel="Handwritten source line"
          resizeMode="contain"
          style={{ height: large ? 156 : 84, flex: 1, minWidth: large ? 780 : 0 }}
          source={{ uri: 'data:image/jpeg;base64,' + row.preview }}
        />
      </ScrollView>
      <Action title={large ? 'Fit line' : 'Enlarge line'} tone="soft" onPress={() => zoom(!large)} />
      <Text style={s.hint}>
        {numbers
          ? 'Check every digit, decimal and unit.'
          : row.uncertain
            ? 'Uncertain reading. Check spelling and missing words.'
            : 'Check the text against your handwriting.'}
      </Text>
      <Field
        multiline
        autoCorrect={false}
        accessibilityLabel="Correct this line"
        value={row.text}
        onChangeText={(v) => update(editLine(row, v))}
      />
      <Alternatives row={row} update={update} rows={rows} />
    </View>
  );
}
function discard(action: () => void) {
  Alert.alert('Discard these readings?', 'All edits and checked lines in this selection will be lost.', [
    { text: 'Keep reviewing', style: 'cancel' },
    { text: 'Discard', style: 'destructive', onPress: action },
  ]);
}
function Navigation({ index, count, go }: { index: number; count: number; go: (n: number) => void }) {
  return (
    <View style={s.spread}>
      <Action title="Previous" tone="plain" disabled={!index} onPress={() => go(index - 1)} />
      <Text style={s.title}>
        {index + 1} / {count}
      </Text>
      <Action title="Next" tone="plain" disabled={index === count - 1} onPress={() => go(index + 1)} />
    </View>
  );
}
function Review({ state, accept }: { state: State; accept: Props['accept'] }) {
  const [index, go] = useState(0);
  const { rows, setRows } = state;
  const row = rows[index];
  const kept = rows.filter((item) => item.checked).length;
  const update = (next: Line) => setRows((old) => old.map((item, i) => (i === index ? next : item)));
  function keep(checked: boolean) {
    update({ ...row, checked });
    if (index < rows.length - 1) go(index + 1);
  }
  return (
    <>
      <Text style={s.hint}>Lines can be missed or merged. Only checked lines will be added.</Text>
      <Navigation index={index} count={rows.length} go={go} />
      <Compare rows={rows} key={index} row={row} update={update} />
      <Action
        title={row.checked ? '✓ Checked' : 'I checked this line'}
        disabled={!row.text.trim() || row.checked}
        onPress={() => keep(true)}
      />
      <Action tone="soft" title={row.checked ? 'Uncheck line' : 'Skip line'} onPress={() => keep(false)} />
      <Action
        tone="bright"
        title={`Add ${kept} checked ${kept === 1 ? 'line' : 'lines'}`}
        disabled={!kept}
        onPress={() => accept(confirmed(rows))}
      />
      <Action
        tone="plain"
        title="Discard readings and reselect"
        onPress={() => discard(() => setRows([]))}
      />
    </>
  );
}
export function VisionReview({ preview, back, accept }: Props) {
  const state = useVision(preview);
  const close = () => (state.rows.length ? discard(back) : back());
  return (
    <Modal visible animationType="slide" onRequestClose={close}>
      <Page key={state.rows.length ? 'review' : 'setup'} modal>
        <Section title="Visual reader">
          <Action title="Back" tone="plain" onPress={close} />
        </Section>
        {state.rows.length ? (
          <Review state={state} accept={accept} />
        ) : (
          <Setup state={state} preview={preview} />
        )}
      </Page>
    </Modal>
  );
}
