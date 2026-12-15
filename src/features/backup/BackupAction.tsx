import { useRef, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { Download, Upload } from 'lucide-react-native';
import { Action, Notice, useSkin } from '../../ui/kit';
import { transfer } from './service';
import { storageMessage } from '../decks';
function useBackup(deckId?: string, refresh?: () => void) {
  const [busy, wait] = useState(false);
  const [error, warn] = useState('');
  const [message, show] = useState('');
  const lock = useRef(false);
  async function run() {
    if (lock.current) return;
    lock.current = true;
    wait(true);
    warn('');
    show('');
    const res = await transfer(deckId);
    lock.current = false;
    wait(false);
    if (res.ok) {
      show(res.value);
      if (res.value) refresh?.();
      return;
    }
    const code = res.error.code;
    if (code === 'CANCELLED') return;
    if (code === 'INVALID_BACKUP')
      return warn('Invalid or oversized deck. Use an Inkall JSON backup up to 8 MB and 10,000 cards.');
    if (code === 'BACKUP_FILE') return warn('Could not read or write this file. Try local storage.');
    warn(storageMessage(code));
  }
  return { busy, error, message, run };
}
export function BackupAction({ deckId, refresh }: { deckId?: string; refresh?: () => void }) {
  const { s } = useSkin();
  const { busy, error, message, run } = useBackup(deckId, refresh);
  function choose() {
    if (!deckId) return run();
    Alert.alert(
      'Export this deck?',
      'Cards, schedules and exam date are saved as plain text. Choose a private folder on your phone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Choose folder', onPress: run },
      ],
    );
  }
  return (
    <View>
      <Action
        disabled={busy}
        title={busy ? 'Please wait…' : deckId ? 'Export deck' : 'Restore from backup'}
        tone="plain"
        icon={deckId ? Upload : Download}
        onPress={choose}
      />
      <Notice message={error} />
      {!!message && (
        <Text accessibilityLiveRegion="polite" style={s.hint}>
          {message}
        </Text>
      )}
    </View>
  );
}
