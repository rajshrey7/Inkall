import { useCallback, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { progressService } from './index';
import type { summarize } from './calendar';

export function useProgress() {
  const [stats, update] = useState<ReturnType<typeof summarize>>();
  const [error, setError] = useState('');
  const refresh = useCallback(async () => {
    const result = await progressService.read();
    setError(result.ok ? '' : 'Could not load study activity.');
    if (result.ok) update(result.value);
  }, []);
  useFocusEffect(
    useCallback(() => {
      let timer: ReturnType<typeof setTimeout>;
      function sync() {
        clearTimeout(timer);
        void refresh();
        const tomorrow = new Date();
        tomorrow.setHours(24, 0, 0, 0);
        timer = setTimeout(sync, Math.max(1, tomorrow.getTime() - Date.now()));
      }
      sync();
      const sub = AppState.addEventListener('change', (state) => {
        if (state === 'active') sync();
      });
      return () => {
        clearTimeout(timer);
        sub.remove();
      };
    }, [refresh]),
  );
  async function change(goal: number) {
    const result = await progressService.setGoal(goal);
    if (result.ok) await refresh();
    else
      setError(
        result.error.code === 'INVALID_GOAL'
          ? 'Enter a goal from 1 to 999.'
          : 'Could not save your goal.',
      );
    return result.ok;
  }
  return { stats, refresh, error, change };
}
