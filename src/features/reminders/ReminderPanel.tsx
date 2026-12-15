import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Bell } from 'lucide-react-native';
import { Linking, Text, View } from 'react-native';
import { Action, Notice, useSkin } from '../../ui/kit';
import { reminders } from './service';
function useReminder() {
  const [minute, set] = useState<number | null>(null);
  const [error, warn] = useState('');
  const [busy, wait] = useState(false);
  const change = useCallback(async (value?: number | null) => {
    wait(true);
    const result = await reminders(value);
    wait(false);
    if (!result.ok)
      return warn(
        result.error.code === 'REMINDER_DENIED'
          ? 'Allow study reminders in Android settings.'
          : 'Could not update reminders. Please try again.',
      );
    warn('');
    set(result.value);
  }, []);
  useFocusEffect(
    useCallback(() => {
      void change();
    }, [change]),
  );
  const time = new Date();
  time.setHours(Math.floor((minute ?? 1140) / 60), (minute ?? 1140) % 60, 0, 0);
  function choose() {
    DateTimePickerAndroid.open({
      mode: 'time',
      value: time,
      onValueChange: (_, d) => change(d.getHours() * 60 + d.getMinutes()),
    });
  }
  return { minute, error, busy, choose, time, change };
}
export function ReminderPanel() {
  const { s } = useSkin();
  const { minute, error, busy, choose, time, change } = useReminder();
  return (
    <View style={s.panel}>
      <Text style={s.title}>Study reminders</Text>
      <Text style={s.hint}>
        Get a daily reminder and one extra alert 48 hours before each upcoming exam. Times are approximate.
      </Text>
      <Action
        icon={Bell}
        disabled={busy}
        tone="soft"
        title={
          minute === null
            ? 'Choose a time'
            : 'Daily · ' + time.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
        }
        onPress={choose}
      />
      <Notice message={error} />
      {!!error && <Action title="Android settings" tone="plain" onPress={() => Linking.openSettings()} />}
      {(minute !== null || !!error) && (
        <Action disabled={busy} tone="plain" title="Turn off reminders" onPress={() => change(null)} />
      )}
    </View>
  );
}
