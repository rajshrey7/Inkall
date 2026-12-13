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
  const [version, select] = useState<'original' | 'enhanced'>(scan.enhanced ? 'enhanced' : 'original');
  const [edits, edit] = useState({ original: scan.original, enhanced: scan.enhanced });
  const text = edits[version];
  return (
    <Modal visible animationType="slide" onRequestClose={cancel}>
      <Page modal>
        <Section title="Check handwriting">
          <Action title="Cancel" tone="plain" onPress={cancel} />
        </Section>
        {!!scan.preview && <Photo preview={scan.preview} />}
        {scan.original && scan.enhanced ? (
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
        ) : null}
        <Text style={s.hint}>
          {!scan.original && !scan.enhanced
            ? 'No text detected. Type from the page or cancel and try a closer photo.'
            : 'Check names, numbers and missing words. Only the text shown below will be added.'}
        </Text>
        <Field
          multiline
          autoCorrect={false}
          accessibilityLabel="Correct scanned text"
          style={{ minHeight: 150, maxHeight: 320, lineHeight: 24 }}
          value={text}
          onChangeText={(v) => edit((old) => ({ ...old, [version]: v }))}
        />
        <Action title="Add to notes" disabled={!text.trim()} onPress={() => accept(text.trim())} />
      </Page>
    </Modal>
  );
}
