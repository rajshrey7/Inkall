import { Camera, Image, FileText, X } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { s, c, Field, Action, IconButton, Notice } from '../../ui/kit';
import type { useCapture } from './useCapture';
const options = [
  ['camera', 'Camera', Camera],
  ['image', 'Image', Image],
  ['pdf', 'PDF', FileText],
] as const;
export function ImportBar({
  capture,
  disabled,
}: {
  capture: ReturnType<typeof useCapture>;
  disabled: boolean;
}) {
  const { doc, select, page, close, busy, error, choose, add } = capture;
  const blocked = busy || disabled;
  return (
    <View style={s.col}>
      {!doc ? (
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
      ) : (
        <View style={s.panel}>
          <View style={s.spread}>
            <Text style={s.title}>Import a PDF page</Text>
            {!blocked && (
              <IconButton title="Close PDF" icon={X} onPress={close} />
            )}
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
            title="Append page to notes"
            tone="soft"
            disabled={
              blocked ||
              !/^\d+$/.test(page) ||
              Number(page) < 1 ||
              Number(page) > doc.pages
            }
            onPress={add}
          />
        </View>
      )}
      {busy && (
        <Text accessibilityLiveRegion="polite" style={s.hint}>
          Reading on this device…
        </Text>
      )}
      <Notice message={error} />
    </View>
  );
}
