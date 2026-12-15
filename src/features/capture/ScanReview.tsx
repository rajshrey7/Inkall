import { Cloud } from '../cloud/Cloud';
import { configured } from '../cloud/service';
import { VisionReview } from '../vision/VisionReview';
import { useState } from 'react';
import { Image, Modal, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { ZoomIn, ZoomOut } from 'lucide-react-native';
import { Action, Field, Page, Section, s } from '../../ui/kit';
import type { Scan } from '../ocr';

type Props = { scan: Scan; accept: (text: string) => void; cancel: () => void };
function Photo({ preview }: { preview: string }) {
  const [zoom, toggle] = useState(false);
  const { width } = useWindowDimensions();
  const size = Math.min(width - 40, 610);
  return (
    <View style={s.col}>
      <Section title="Your page">
        <Action
          tone="plain"
          icon={zoom ? ZoomOut : ZoomIn}
          title={zoom ? 'Fit page' : 'Enlarge'}
          onPress={() => toggle(!zoom)}
        />
      </Section>
      <ScrollView horizontal style={{ height: zoom ? 360 : 230 }} showsHorizontalScrollIndicator>
        <ScrollView nestedScrollEnabled style={{ width: zoom ? size * 2.4 : size }} key={String(zoom)}>
          <Image
            source={{ uri: 'data:image/jpeg;base64,' + preview }}
            resizeMode="contain"
            accessibilityLabel="Original handwritten page"
            style={{
              width: zoom ? size * 2.4 : size,
              height: zoom ? size * 3.2 : 230,
              backgroundColor: '#EEEFE8',
            }}
          />
        </ScrollView>
      </ScrollView>
    </View>
  );
}
export function ScanReview({ scan, accept, cancel }: Props) {
  const [visual, show] = useState(!!scan.preview && !configured);
  const [version, select] = useState<'original' | 'enhanced'>(scan.enhanced ? 'enhanced' : 'original');
  const [edits, edit] = useState({ original: scan.original, enhanced: scan.enhanced });
  if (visual) return <VisionReview preview={scan.preview} back={() => show(false)} accept={accept} />;
  return (
    <Modal visible animationType="slide" onRequestClose={cancel}>
      <Comparison
        scan={scan}
        accept={accept}
        cancel={cancel}
        version={version}
        select={select}
        text={edits[version]}
        change={(v) => edit((old) => ({ ...old, [version]: v }))}
        read={() => show(true)}
      />
    </Modal>
  );
}
type Selection = 'original' | 'enhanced';
type ModeProps = { version: Selection; select: (mode: Selection) => void };
function Modes({ version, select }: ModeProps) {
  return (
    <View style={s.row}>
      {(['original', 'enhanced'] as const).map((v) => (
        <View key={v} style={{ flex: 1 }}>
          <Action
            title={v === 'original' ? 'Original' : 'Enhanced'}
            tone={v === version ? 'primary' : 'soft'}
            onPress={() => select(v)}
          />
        </View>
      ))}
    </View>
  );
}
type Editor = Props & ModeProps & { text: string; change: (v: string) => void; read: () => void };
function Comparison({ scan, accept, cancel, version, select, text, change, read }: Editor) {
  const [cloud, draft] = useState<string>();
  return (
    <Page modal>
      <Section title="Check handwriting">
        <Action title="Cancel" tone="plain" onPress={cancel} />
      </Section>
      {!!scan.preview && <Photo preview={scan.preview} />}
      {!!scan.preview && cloud === undefined && <Cloud kind="read" value={scan.preview} done={draft} />}
      {cloud !== undefined && (
        <>
          <Text style={s.title}>Cloud draft · Check numbers and units</Text>
          <Action tone="soft" title="Discard cloud draft" onPress={() => draft(undefined)} />
        </>
      )}
      {cloud === undefined && !!scan.preview && (
        <Action title="Read visually · Beta" tone="bright" onPress={read} />
      )}
      {cloud === undefined && !!scan.original && !!scan.enhanced && (
        <Modes version={version} select={select} />
      )}
      <Text style={s.hint}>
        {cloud === undefined && !scan.original && !scan.enhanced
          ? 'No text detected. Type from the page or cancel and try a closer photo.'
          : 'Check names, numbers and missing words. Only the text shown below will be added.'}
      </Text>
      <Field
        multiline
        autoCorrect={false}
        accessibilityLabel="Correct scanned text"
        style={{ minHeight: 150, maxHeight: 320, lineHeight: 24 }}
        value={cloud ?? text}
        onChangeText={cloud === undefined ? change : draft}
      />
      {!!cloud?.includes('[?]') && <Text style={s.error}>Resolve each [?] against the photo first.</Text>}
      <Action
        title={cloud === undefined ? 'Add to notes' : 'I checked the draft · Add to notes'}
        disabled={!(cloud ?? text).trim() || !!cloud?.includes('[?]')}
        onPress={() => accept((cloud ?? text).trim())}
      />
    </Page>
  );
}
