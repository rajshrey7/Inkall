import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { AppState } from 'react-native';
import { reviewService } from './index';
import { localStart } from '../srs/planner';
export function usePlanner() {
  const [result, set] = useState<Awaited<ReturnType<typeof reviewService.plans>>>();
  const [error, warn] = useState('');
  const [revision, tick] = useState(0);
  const refresh = useCallback(() => tick(revision + 1), [revision]);
  useFocusEffect(
    useCallback(() => {
      let active = true;
      let timer: ReturnType<typeof setTimeout>;
      const sub = AppState.addEventListener('change', (v) => {
        if (v === 'active') refresh();
      });
      void reviewService.plans().then((res) => {
        if (!active) return;
        set(res);
        if (res.ok) {
          const midnight = localStart(new Date(), 1);
          const next = Math.min(midnight, res.value.nextDue ?? midnight);
          timer = setTimeout(refresh, Math.max(500, next - Date.now()));
        }
      });
      return () => {
        active = false;
        sub.remove();
        clearTimeout(timer);
      };
    }, [refresh]),
  );
  async function change(n: number) {
    const res = await reviewService.setLimit(n);
    warn(res.ok ? '' : 'Could not update your daily limit.');
    if (res.ok) refresh();
  }
  return {
    data: result?.ok ? result.value : null,
    error: result && !result.ok ? 'Could not load the plan.' : error,
    refresh,
    change,
  };
}
