import { requireOptionalNativeModule } from 'expo';
import { useState } from 'react';
import { Alert, Pressable, Switch, Text, View } from 'react-native';
import { ChevronDown, ChevronUp, Sparkles, Download } from 'lucide-react-native';
import { Action, c, s } from '../../ui/kit';
import { model } from './index';
import type { useModel } from './useModel';

const supported = requireOptionalNativeModule<{ has64BitRuntime: boolean }>('InkallReader')?.has64BitRuntime;

type Props = { ai: ReturnType<typeof useModel>; disabled: boolean };
function confirmRemoval(ai: Props['ai']) {
  Alert.alert('Remove AI model?', 'Your decks and cards will stay on this device.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Remove', style: 'destructive', onPress: ai.remove },
  ]);
}
function ModelOptions({ ai, disabled }: Props) {
  return (
    <>
      <Text style={s.hint}>
        {model.name} runs offline after setup. Notes stay on your phone. Review AI answers for mistakes.
      </Text>
      {ai.ready ? (
        <>
          <View style={s.spread}>
            <Text style={s.title}>Use AI for drafts</Text>
            <Switch
              accessibilityLabel="Use AI for drafts"
              value={ai.enabled}
              disabled={ai.busy || disabled}
              onValueChange={(next) => {
                ai.clear();
                ai.toggle(next);
              }}
            />
          </View>
          <Action title="Remove model" tone="plain" disabled={ai.busy} onPress={() => confirmRemoval(ai)} />
        </>
      ) : (
        ai.percent === undefined && (
          <Action tone="soft" title="Download model" icon={Download} disabled={disabled} onPress={ai.download} />
        )
      )}
    </>
  );
}
export function ModelPanel({ ai, disabled }: Props) {
  const [expanded, expand] = useState(false);
  if (!supported)
    return <Text style={s.hint}>On-device AI requires a 64-bit Android build. Quick cards work offline.</Text>;
  const Icon = expanded ? ChevronUp : ChevronDown;
  return (
    <View style={s.panel}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={() => expand(!expanded)}
        style={s.row}
      >
        <Sparkles size={22} color={c.pine} />
        <View style={{ flex: 1 }}>
          <Text style={s.title}>On-device AI</Text>
          <Text style={s.hint}>
            {ai.enabled
              ? 'Enabled · up to 1,800 characters'
              : ai.ready
                ? 'Off · using quick cards'
                : 'Optional · 491 MB download'}
          </Text>
        </View>
        <Icon size={19} color={c.pine} />
      </Pressable>
      {expanded && <ModelOptions ai={ai} disabled={disabled} />}
      {ai.percent !== undefined && (
        <Action tone="soft" title={'Cancel download · ' + ai.percent + '%'} onPress={ai.cancel} />
      )}
    </View>
  );
}
