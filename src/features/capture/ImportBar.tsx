import { Camera, Image, FileText, X } from 'lucide-react-native';
import { Switch, Pressable, Text, View } from 'react-native';
import { s, c, Field, Action, IconButton, Notice } from '../../ui/kit';
import type { useCapture } from './useCapture';
import { ScanReview } from './ScanReview';
const options = [
  ['camera', 'Camera', Camera],
  ['image', 'Image', Image],
  ['pdf', 'PDF', FileText],
] as const;

type Props = { capture: ReturnType<typeof useCapture>; disabled: boolean };
function Sources({ capture: { choose }, disabled: blocked }: Props) {
  return (
    <View style={s.row}>
      {options.map(([kind, label, Icon]) => (
        <Pressable
          key={kind}
          accessibilityRole="button"
          disabled={blocked}
          onPress={() => choose(kind)}
          style={({ pressed }) => [
            s.panel,
            {
              flex: 1,
              paddingHorizontal: 2,
              paddingVertical: 14,
              alignItems: 'center',
              gap: 6,
              opacity: blocked || pressed ? 0.55 : 1,
            },
          ]}
        >
          <Icon size={23} color={c.pine} />
          <Text style={s.hint}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}
function PdfPage({ capture, disabled: blocked }: Props) {
  const { doc, page, select, close, add } = capture;
  if (!doc) return null;
  return (
    <View style={s.panel}>
      <View style={s.spread}>
        <Text style={s.title}>Import a PDF page</Text>
        {!blocked && <IconButton title="Close PDF" icon={X} onPress={close} />}
      </View>
      <View style={s.row}>
        <Text style={s.hint}>Page</Text>
        <Field
          style={{ flex: 1 }}
          editable={!blocked}
          keyboardType="number-pad"
          accessibilityLabel="PDF page"
          value={page}
          onChangeText={select}
        />
        <Text style={s.hint}>of {doc.pages}</Text>
      </View>
      <Action
        title={capture.manual ? 'Read handwritten page' : 'Append page to notes'}
        tone="soft"
        disabled={blocked || !/^\d+$/.test(page) || Number(page) < 1 || Number(page) > doc.pages}
        onPress={add}
      />
    </View>
  );
}
export function ImportBar({ capture, disabled }: Props) {
  const { busy, error, doc } = capture;
  const Component = doc ? PdfPage : Sources;
  return (
    <View style={s.col}>
      <View style={s.spread}>
        <View style={{ flex: 1 }}>
          <Text style={s.title}>Handwriting</Text>
          <Text style={s.hint}>
            {capture.manual
              ? 'Select one column in the visual reader. A close, straight photo works best.'
              : 'Turn on for handwritten images and scanned PDFs.'}
          </Text>
        </View>
        <Switch
          accessibilityLabel="Handwriting"
          value={capture.manual}
          onValueChange={capture.setManual}
          disabled={busy || disabled}
          trackColor={{ true: c.pine }}
        />
      </View>
      {capture.scan && <ScanReview scan={capture.scan} accept={capture.accept} cancel={capture.cancel} />}
      <Component capture={capture} disabled={busy || disabled} />
      {busy && (
        <Text accessibilityLiveRegion="polite" style={s.hint}>
          {capture.manual ? 'Reading the page and enhancing contrast…' : 'Reading on this device…'}
        </Text>
      )}
      <Notice message={error} />
    </View>
  );
}
