import { Text } from 'react-native';
import { NotePreview } from '../features/generation/NotePreview';
import { useDecks } from '../features/decks/useDecks';
import { Page, Notice, s, Action } from './kit';

export default function CreateScreen() {
  const { items, error, refresh } = useDecks();
  return (
    <Page>
      <Text style={s.h1}>Create cards</Text>
      <Notice message={error} />
      {!!error && <Action title="Retry" onPress={refresh} />}
      <NotePreview decks={items} refresh={refresh} />
    </Page>
  );
}
