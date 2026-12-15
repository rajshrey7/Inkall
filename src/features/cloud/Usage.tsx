import { useState, useEffect } from 'react';
import { View, Text } from 'react-native';
import * as vault from 'expo-secure-store';
import { Action, useSkin } from '../../ui/kit';
import { configured, endpoint } from './service';
import { setMeter, useMeter } from './meter';
export const key = 'inkall.' + endpoint?.slice(8).replace(/[^a-zA-Z0-9.-]/g, '_');
export function Usage() {
  const { s, c } = useSkin();
  const data = useMeter();
  const [message, warn] = useState('');
  const [busy, set] = useState(false);
  useEffect(() => {
    if (!configured) return;
    let active = true;
    if (data) void vault.setItemAsync(key + '.usage', JSON.stringify(data)).catch(() => {});
    else
      void vault
        .getItemAsync(key + '.usage')
        .then((raw) => {
          if (active && raw) setMeter(JSON.parse(raw));
        })
        .catch(() => {});
    return () => {
      active = false;
    };
  }, [data]);
  if (!configured) return null;
  async function refresh() {
    set(true);
    warn('');
    const ctrl = new AbortController(),
      timer = setTimeout(() => ctrl.abort(), 60000);
    try {
      const code = await vault.getItemAsync(key);
      if (!code) return warn('Enable Remember on this phone during a cloud request to refresh usage.');
      const res = await fetch(endpoint + '/usage', {
        signal: ctrl.signal,
        redirect: 'error',
        headers: { Authorization: 'Bearer ' + code },
      });
      if (!res.ok) throw Error();
      setMeter(await res.json());
    } catch {
      warn('Usage unavailable. Check your saved code and connection.');
    } finally {
      clearTimeout(timer);
      set(false);
    }
  }
  return (
    <View style={[s.panel, { backgroundColor: c.sky }]}>
      <View style={s.spread}>
        <Text style={s.title}>Inkall cloud</Text>
        <Action tone="plain" title={busy ? 'Checking…' : 'Refresh'} disabled={busy} onPress={refresh} />
      </View>
      {data && (
        <Text style={s.h2}>
          {data.remaining} / {data.limit} left
        </Text>
      )}
      <Text style={s.hint}>
        {data ? 'Last response · ' + data.day + ' · Pacific day' : 'Usage appears after a cloud request.'}{' '}
        Gemini limits can differ.
      </Text>
      {!!message && <Text style={s.hint}>{message}</Text>}
    </View>
  );
}
