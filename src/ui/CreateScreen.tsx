import { Usage } from '../features/cloud/Usage';
import { Text } from 'react-native';
import { NotePreview } from '../features/generation/NotePreview';
import { useDecks } from '../features/decks/useDecks';
import { Page, Notice, Action, useSkin } from './kit';

export default function CreateScreen() {
  const { s } = useSkin();
  const { items, error, refresh } = useDecks();
  return (
    <Page>
      <Text style={s.h1}>Create cards</Text>
      <Notice message={error} />
      {!!error && <Action title="Retry" onPress={refresh} />}
      <NotePreview decks={items} refresh={refresh} />
      <Usage />
    </Page>
  );
}
