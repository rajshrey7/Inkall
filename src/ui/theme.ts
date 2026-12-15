import { createContext, useContext, useState, useEffect } from 'react';
import { StyleSheet, useColorScheme } from 'react-native';
import * as vault from 'expo-secure-store';
export const c = {
  paper: '#FAF9F6',
  ink: '#292B32',
  pine: '#36574D',
  muted: '#60616C',
  line: '#E4E1DA',
  mint: '#DDEDD5',
  lime: '#FFF0C9',
  gold: '#F9BC60',
  white: '#FFFFFF',
  red: '#972945',
  rose: '#F8DDE5',
  lavender: '#E8E0F7',
  sky: '#DCEAF7',
  peach: '#FCE2D2',
  onPine: '#FFFFFF',
  amber: '#874814',
};
const night: typeof c = {
  paper: '#191920',
  ink: '#F6F3FA',
  pine: '#AEDBCC',
  muted: '#C3BFCC',
  line: '#464351',
  mint: '#283F37',
  lime: '#483B25',
  gold: '#F6BE65',
  white: '#24242E',
  red: '#FFACC4',
  rose: '#512D40',
  lavender: '#3A3455',
  sky: '#283B52',
  peach: '#4C332F',
  onPine: '#172D27',
  amber: '#FFD192',
};
export const f = { title: 'Lora', body: 'Manrope', bold: 'ManropeBold' };
const stylesFor = (c: typeof night) =>
  StyleSheet.create({
    page: { flex: 1, backgroundColor: c.paper },
    body: {
      paddingHorizontal: 20,
      paddingTop: 16,
      paddingBottom: 120,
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
      borderRadius: 24,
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
      borderColor: c.muted,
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
export const s = stylesFor(c);
const daySkin = { c, s };
const nightSkin = { c: night, s: stylesFor(night) };
export const Theme = createContext({
  mode: 'System',
  name: '',
  dark: false,
  save: (_mode: string, _name: string) => {},
});
export function useSkin() {
  return useContext(Theme).dark ? nightSkin : daySkin;
}
export function usePreferences() {
  const scheme = useColorScheme();
  const [prefs, set] = useState({ mode: 'System', name: '' });
  useEffect(() => {
    void vault
      .getItemAsync('appearance')
      .then((raw) => {
        if (raw) set(JSON.parse(raw));
      })
      .catch(() => {});
  }, []);
  function save(mode: string, name: string) {
    set({ mode, name });
    void vault.setItemAsync('appearance', JSON.stringify({ mode, name })).catch(() => {});
  }
  return { ...prefs, save, dark: prefs.mode === 'Dark' || (prefs.mode === 'System' && scheme === 'dark') };
}
