import { ActivityIndicator } from 'react-native';
import { useSkin, f } from './theme';
import * as haptics from 'expo-haptics';
import type { LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, Text, TextInput, View, type TextInputProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
export { Theme, useSkin, usePreferences, c, s, f } from './theme';

export function Loading({ label }: { label: string }) {
  const { c, s } = useSkin();
  return (
    <View style={[s.row, s.panel]}>
      <ActivityIndicator color={c.pine} />
      <Text accessibilityLiveRegion="polite" style={s.hint}>
        {label}
      </Text>
    </View>
  );
}
export function Page({ children, modal = false }: { children: ReactNode; modal?: boolean }) {
  const { s } = useSkin();
  return (
    <SafeAreaView style={s.page} edges={modal ? undefined : ['top', 'left', 'right']}>
      <ScrollView
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={s.body}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}
export function Field(props: TextInputProps) {
  const { c, s } = useSkin();
  return (
    <TextInput
      placeholderTextColor={c.muted}
      selectionColor={c.pine}
      {...props}
      style={[s.input, props.multiline && { textAlignVertical: 'top' }, props.style]}
    />
  );
}
const palette = (c: ReturnType<typeof useSkin>['c']) => ({
  primary: [c.pine, c.onPine],
  soft: [c.mint, c.ink],
  bright: [c.lime, c.ink],
  plain: ['transparent', c.pine],
  danger: [c.rose, c.red],
});
export function Action({
  title,
  icon: Icon,
  onPress,
  disabled,
  tone = 'primary',
}: {
  title: string;
  icon?: LucideIcon;
  onPress: () => void;
  disabled?: boolean;
  tone?: keyof ReturnType<typeof palette>;
}) {
  const { c, s } = useSkin();
  const [backgroundColor, color] = palette(c)[tone];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      disabled={disabled}
      accessibilityState={{ disabled }}
      onPress={() => {
        void haptics.selectionAsync().catch(() => {});
        onPress();
      }}
      style={({ pressed }) => [s.button, { backgroundColor, opacity: disabled ? 0.48 : pressed ? 0.72 : 1 }]}
    >
      {Icon && <Icon color={color} size={19} />}
      <Text
        style={{
          fontFamily: f.bold,
          fontSize: 15,
          color,
          flexShrink: 1,
          textAlign: 'center',
        }}
      >
        {title}
      </Text>
    </Pressable>
  );
}
export function IconButton({
  title,
  icon: Icon,
  onPress,
  danger = false,
}: {
  title: string;
  icon: LucideIcon;
  onPress: () => void;
  danger?: boolean;
}) {
  const { c } = useSkin();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={() => {
        void haptics.selectionAsync().catch(() => {});
        onPress();
      }}
      style={({ pressed }) => ({
        height: 44,
        width: 44,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 16,
        backgroundColor: pressed ? c.mint : 'transparent',
      })}
    >
      <Icon color={danger ? c.red : c.pine} size={20} />
    </Pressable>
  );
}
export function Notice({ message }: { message: string }) {
  const { c, s } = useSkin();
  return message ? (
    <Text
      accessibilityRole="alert"
      style={[s.error, { backgroundColor: c.rose, borderRadius: 14, padding: 12 }]}
    >
      {message}
    </Text>
  ) : null;
}
export function Section({ title, children }: { title: string; children?: ReactNode }) {
  const { s } = useSkin();
  return (
    <View style={s.spread}>
      <Text accessibilityRole="header" style={[s.h2, { flexShrink: 1 }]}>
        {title}
      </Text>
      {children}
    </View>
  );
}
