import { Access } from '../cloud/Access';
import { Camera, Image, FileText, X } from 'lucide-react-native';
import { Switch, Pressable, Text, View } from 'react-native';
import { Field, Action, IconButton, Notice, useSkin } from '../../ui/kit';
import type { useCapture } from './useCapture';
import { ScanReview } from './ScanReview';
const options = [
  ['camera', 'Camera', Camera],
  ['image', 'Image', Image],
  ['pdf', 'PDF', FileText],
] as const;

type Props = { capture: ReturnType<typeof useCapture>; disabled: boolean };
function Sources({ capture: { choose }, disabled: blocked }: Props) {
  const { c, s } = useSkin();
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
              backgroundColor: kind === 'pdf' ? c.peach : kind === 'camera' ? c.lavender : c.sky,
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
  const { s } = useSkin();
  const { doc, page, select, close, add } = capture;
  if (!doc) return null;
  return (
    <View style={s.panel}>
      <View style={s.spread}>
        <Text style={s.title}>Import PDF</Text>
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
      <Range capture={capture} disabled={blocked} />
      <Action
        title={capture.manual ? 'Preview one page' : 'Append page to notes'}
        tone="soft"
        disabled={blocked || !/^\d+$/.test(page) || Number(page) < 1 || Number(page) > doc.pages}
        onPress={add}
      />
    </View>
  );
}
export function ImportBar({ capture, disabled }: Props) {
  const { c, s } = useSkin();
  const { busy, error, doc } = capture;
  const Component = doc ? PdfPage : Sources;
  return (
    <View style={s.col}>
      <View style={s.spread}>
        <View style={{ flex: 1 }}>
          <Text style={s.title}>Handwriting</Text>
          <Text style={s.hint}>
            {capture.manual
              ? 'Review handwritten images or select a PDF range. A close, straight photo works best.'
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

function Range({ capture, disabled }: Props) {
  const { s } = useSkin();
  const { range: r } = capture;
  return (
    <>
      <Field
        editable={!disabled}
        accessibilityLabel="Last PDF page"
        keyboardType="number-pad"
        value={r.last}
        onChangeText={r.end}
        placeholder="Through page · default is last page"
      />
      <Text style={s.hint}>
        {r.valid
          ? 'Pages ' + r.from + '–' + r.to + ' · Check the imported draft before generating cards.'
          : 'Enter a valid page range.'}
      </Text>
      <Access
        title="Transcribe range with Gemini"
        disabled={disabled || !r.valid}
        run={r.readRange}
        done={r.done}
        scope={
          'Send each complete PDF page from ' +
          r.from +
          ' through ' +
          r.to +
          ' for transcription. One request per page. Cancel discards this run. Check numbers against the original.'
        }
      />
      <Action
        title="Import range offline"
        tone="soft"
        disabled={disabled || !r.valid}
        onPress={capture.importOffline}
      />
    </>
  );
}
