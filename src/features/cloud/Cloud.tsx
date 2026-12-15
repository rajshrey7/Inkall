import { useEffect, useRef, useState } from 'react';
import { Modal, Text, View } from 'react-native';
import { Action, Field, Page, s } from '../../ui/kit';
import { configured, request } from './service';
import type { DraftCard } from '../generation';
type Props = { disabled?: boolean } & (
  | { kind: 'read'; value: string; done: (text: string) => void }
  | { kind: 'study'; value: string; done: (data: { cards: DraftCard[]; message: string }) => void }
);
function useCloud(props: Props, close: () => void) {
  const [token, set] = useState('');
  const [busy, wait] = useState(false);
  const [error, warn] = useState('');
  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), []);
  async function send() {
    if (pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    const timer = setTimeout(() => controller.abort(), 90000);
    wait(true);
    warn('');
    const result = await request(props.kind, props.value, token, controller.signal);
    clearTimeout(timer);
    pending.current = null;
    wait(false);
    if (!result.ok) {
      if (result.error.code === 'CLOUD_AUTH') return warn('Incorrect Inkall access code.');
      if (result.error.code === 'AI_LIMIT')
        return warn('Cloud request limit reached. Try later or use offline mode.');
      return warn('No usable result. Check your connection or try a smaller, clearer selection.');
    }
    close();
    if (props.kind === 'read' && 'text' in result.value) props.done(result.value.text);
    if (props.kind === 'study' && 'cards' in result.value)
      props.done({
        cards: result.value.cards.map((card) => ({ ...card, source: 'llm' })),
        message: ['Check every answer against its source.', ...result.value.highlights].join('\n• '),
      });
  }
  return { token, set, busy, error, send };
}
function Consent({ props, close }: { props: Props; close: () => void }) {
  const { token, set, busy, error, send } = useCloud(props, close);
  const read = props.kind === 'read';
  return (
    <Modal
      visible
      onRequestClose={() => {
        if (!busy) close();
      }}
      animationType="slide"
    >
      <Page modal>
        <Text style={s.h2}>{read ? 'Read this page' : 'Create study cards'}</Text>
        <Text style={s.text}>
          Send {read ? 'the entire displayed page, including background details' : 'all text in Your notes'}{' '}
          to the Inkall server and Google Gemini for this request. Free-tier data may be used for training and
          reviewed by people. Do not send personal, confidential or sensitive content. Adults only. API
          charges may apply.
        </Text>
        <Text style={s.hint}>
          {read
            ? 'The transcription is a draft. Check all numbers and units before adding it.'
            : 'Confirm the notes are correct. You can edit questions and answers before saving.'}
        </Text>
        <Field
          accessibilityLabel="Inkall access code"
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          editable={!busy}
          placeholder="Inkall access code"
          value={token}
          onChangeText={set}
        />
        <Text style={s.hint}>Use your private Inkall code. Never enter a Gemini API key.</Text>
        {!!error && <Text style={s.error}>{error}</Text>}
        <Action
          title={busy ? 'Working…' : read ? 'Send page for transcription' : 'Confirm and send notes'}
          disabled={
            busy || !/^[a-zA-Z0-9_-]{32,128}$/.test(token.trim()) || /^(sk-|AIza|AQ\.)/.test(token.trim())
          }
          onPress={send}
        />
        <Action title="Cancel" tone="plain" disabled={busy} onPress={close} />
      </Page>
    </Modal>
  );
}
export function Cloud(props: Props) {
  const [open, toggle] = useState(false);
  if (!configured) return null;
  const read = props.kind === 'read';
  const issue =
    props.value.length > (read ? 4000000 : 16000)
      ? 'Choose a smaller selection for cloud AI.'
      : !read && props.value.includes('[?]')
        ? 'Resolve [?] marks before generating cards.'
        : '';
  return (
    <View style={s.col}>
      <Action
        title={read ? 'Read page with cloud AI' : 'Cloud AI · Summary and cards'}
        tone="soft"
        disabled={props.disabled || !!issue || !props.value.trim()}
        onPress={() => toggle(true)}
      />
      {!!issue && <Text style={s.hint}>{issue}</Text>}
      {open && <Consent props={props} close={() => toggle(false)} />}
    </View>
  );
}
