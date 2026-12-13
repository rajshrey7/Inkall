import { reminders } from '../src/features/reminders/service';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { Lora_600SemiBold } from '@expo-google-fonts/lora/600SemiBold';
import { Manrope_500Medium } from '@expo-google-fonts/manrope/500Medium';
import { Manrope_700Bold } from '@expo-google-fonts/manrope/700Bold';
import { c } from '../src/ui/kit';

export default function RootLayout() {
  useEffect(() => {
    void reminders();
    const sub = AppState.addEventListener('change', (v) => {
      if (v === 'active') void reminders();
    });
    return () => sub.remove();
  }, []);
  const [ready, error] = useFonts({
    Lora: Lora_600SemiBold,
    Manrope: Manrope_500Medium,
    ManropeBold: Manrope_700Bold,
  });
  if (!ready && !error) return null;
  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: c.paper },
        }}
      />
    </>
  );
}
