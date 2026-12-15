import { key } from './Usage';
import { useMeter } from './meter';
import { useEffect, useRef, useState } from 'react';
import { Modal, Switch, Text, View } from 'react-native';
import * as vault from 'expo-secure-store';
import { Action, Field, Page, useSkin } from '../../ui/kit';
import type { Result } from '../../core';
import type { Job } from './jobs';
import { configured } from './service';
type Props<T> = {
  title: string;
  scope: string;
  disabled?: boolean;
  run: (job: Job) => Promise<Result<T>>;
  done: (data: T) => void;
};
function useAccess<T>(props: Props<T>, close: () => void) {
  const [token, set] = useState(''),
    [saved, mark] = useState(false),
    [remember, toggle] = useState(false);
  const [error, warn] = useState(''),
    [progress, status] = useState('Loading…');
  const pending = useRef<AbortController | null>(null);
  useEffect(() => {
    let alive = true;
    vault
      .getItemAsync(key)
      .then((v) => {
        if (alive && v) {
          set(v);
          mark(true);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (alive) status('');
      });
    return () => {
      alive = false;
      pending.current?.abort();
    };
  }, []);
  async function forget() {
    try {
      await vault.deleteItemAsync(key);
      mark(false);
      set('');
      toggle(false);
      warn('');
    } catch {
      warn('Could not clear the saved code.');
    }
  }
  async function send() {
    if (pending.current) return;
    const task = (pending.current = new AbortController());
    status('Working…');
    warn('');
    try {
      const result = await props.run({ token: token.trim(), signal: task.signal, status });
      if (task.signal.aborted) return;
      if (!result.ok) return warn(message(result.error.code));
      if (remember && !saved) await vault.setItemAsync(key, token.trim()).catch(() => {});
      if (!task.signal.aborted) {
        close();
        props.done(result.value);
      }
    } catch {
      warn('Request failed. Check your connection and try again.');
    } finally {
      pending.current = null;
      status('');
    }
  }
  return {
    token,
    set,
    saved,
    remember,
    toggle,
    error,
    progress,
    forget,
    send,
    cancel: () => {
      pending.current?.abort();
      close();
    },
  };
}
function message(code: string) {
  if (code === 'CLOUD_AUTH') return 'Incorrect Inkall code. Forget the saved code and enter the current one.';
  if (code === 'AI_LIMIT')
    return 'Cloud limit reached. Minute limits recover automatically. The Inkall daily allowance resets at midnight Pacific time.';
  return 'No usable response. Check connectivity or try a smaller selection.';
}
function Consent<T>({ props, close }: { props: Props<T>; close: () => void }) {
  const { s } = useSkin();
  const meter = useMeter();
  const a = useAccess(props, close);
  const valid = /^[a-zA-Z0-9_-]{32,128}$/.test(a.token.trim()) && !/^(sk-|AIza|AQ\.)/.test(a.token.trim());
  return (
    <Modal visible animationType="slide" onRequestClose={a.cancel}>
      <Page modal>
        <Text style={s.h2}>{props.title}</Text>
        {!!meter && (
          <Text style={s.label}>
            {meter.remaining} / {meter.limit} left · {meter.day} PT
          </Text>
        )}
        <Text style={s.text}>{props.scope}</Text>
        <Text style={s.hint}>
          Inkall sends this selection to Google Gemini through its server. Multiple requests may use quota.
          Free-tier data may be reviewed and used for training. Adults only. Exclude personal or sensitive
          information.
        </Text>
        {a.saved ? (
          <Action title="Forget saved access code" tone="soft" disabled={!!a.progress} onPress={a.forget} />
        ) : (
          <>
            <Field
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              editable={!a.progress}
              accessibilityLabel="Inkall access code"
              placeholder="Inkall access code"
              value={a.token}
              onChangeText={a.set}
            />
            <Text style={s.hint}>Enter your Inkall code. Never enter a Gemini API key.</Text>
            <View style={s.spread}>
              <Text style={s.text}>Remember on this phone</Text>
              <Switch
                accessibilityLabel="Remember code"
                disabled={!!a.progress}
                value={a.remember}
                onValueChange={a.toggle}
              />
            </View>
          </>
        )}
        {!!a.error && <Text style={s.error}>{a.error}</Text>}
        <Action title={a.progress || 'Confirm and send'} disabled={!!a.progress || !valid} onPress={a.send} />
        <Action title="Cancel" tone="plain" onPress={a.cancel} />
      </Page>
    </Modal>
  );
}
export function Access<T>(props: Props<T>) {
  const [open, toggle] = useState(false);
  if (!configured) return null;
  return (
    <>
      <Action title={props.title} disabled={props.disabled} onPress={() => toggle(true)} />
      {open && <Consent props={props} close={() => toggle(false)} />}
    </>
  );
}
