import type { LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export const c = {
  paper: '#F8F8F2',
  ink: '#152F29',
  pine: '#194D40',
  muted: '#536A61',
  line: '#DFE6DC',
  mint: '#DDF0DD',
  lime: '#DFFC90',
  gold: '#FFD288',
  white: '#FFFFFF',
  red: '#A43525',
  rose: '#FFEAE3',
};
export const f = { title: 'Lora', body: 'Manrope', bold: 'ManropeBold' };
export const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: c.paper },
  body: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 36,
    gap: 18,
    maxWidth: 650,
    width: '100%',
    alignSelf: 'center',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  spread: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  col: { gap: 10 },
  panel: {
    backgroundColor: c.white,
    borderWidth: 1,
    borderColor: c.line,
    padding: 17,
    borderRadius: 22,
    gap: 12,
  },
  h1: { fontFamily: f.title, fontSize: 36, color: c.ink, letterSpacing: -1 },
  h2: { fontFamily: f.bold, fontSize: 19, color: c.ink, letterSpacing: -0.5 },
  title: { fontFamily: f.bold, fontSize: 16, color: c.ink },
  text: { fontFamily: f.body, fontSize: 15, lineHeight: 22, color: c.ink },
  label: {
    fontFamily: f.bold,
    fontSize: 11,
    letterSpacing: 1.3,
    color: c.muted,
    textTransform: 'uppercase',
  },
  hint: { fontFamily: f.body, fontSize: 14, lineHeight: 21, color: c.muted },
  input: {
    fontFamily: f.body,
    fontSize: 16,
    padding: 13,
    minHeight: 50,
    color: c.ink,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#B9CABF',
    backgroundColor: c.white,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 15,
    minHeight: 48,
    paddingVertical: 10,
    gap: 8,
    borderRadius: 16,
  },
  error: { fontFamily: f.body, color: c.red, fontSize: 14 },
});
export function Page({
  children,
  modal = false,
}: {
  children: ReactNode;
  modal?: boolean;
}) {
  return (
    <SafeAreaView
      style={s.page}
      edges={modal ? undefined : ['top', 'left', 'right']}
    >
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
  return (
    <TextInput
      placeholderTextColor={c.muted}
      selectionColor={c.pine}
      {...props}
      style={[
        s.input,
        props.multiline && { textAlignVertical: 'top' },
        props.style,
      ]}
    />
  );
}
const tones = {
  primary: [c.pine, c.white],
  soft: [c.mint, c.ink],
  bright: [c.lime, c.ink],
  plain: ['transparent', c.pine],
  danger: [c.rose, c.red],
};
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
  tone?: keyof typeof tones;
}) {
  const [backgroundColor, color] = tones[tone];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      disabled={disabled}
      accessibilityState={{ disabled }}
      onPress={onPress}
      style={({ pressed }) => [
        s.button,
        { backgroundColor, opacity: disabled ? 0.48 : pressed ? 0.72 : 1 },
      ]}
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
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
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
  return message ? (
    <Text accessibilityRole="alert" style={s.error}>
      {message}
    </Text>
  ) : null;
}
export function Section({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <View style={s.spread}>
      <Text accessibilityRole="header" style={[s.h2, { flexShrink: 1 }]}>
        {title}
      </Text>
      {children}
    </View>
  );
}
