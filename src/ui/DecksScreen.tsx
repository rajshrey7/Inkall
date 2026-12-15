import { BackupAction } from '../features/backup/BackupAction';
import { useState } from 'react';
import { Text } from 'react-native';
import { DeckList, NewDeck } from '../features/decks/DeckList';
import { useDecks } from '../features/decks/useDecks';
import { Loading, Page, Field, Notice, Action, useSkin } from './kit';

export default function DecksScreen() {
  const { c, s } = useSkin();
  const { items, error, refresh } = useDecks();
  const [query, search] = useState('');
  const decks = items?.filter((d) => d.name.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <Page>
      <Text style={s.h1}>My decks</Text>
      {!items && !error && <Loading label="Opening library…" />}
      <NewDeck
        refresh={() => {
          search('');
          refresh();
        }}
      />
      <BackupAction
        refresh={() => {
          search('');
          refresh();
        }}
      />
      <Notice message={error} />
      {!!error && <Action title="Retry" onPress={refresh} />}
      {!!items?.length && (
        <Field
          accessibilityLabel="Find a deck"
          value={query}
          onChangeText={search}
          placeholder="Find a deck"
        />
      )}
      {decks && !decks.length && (
        <Text style={[s.hint, s.panel, { backgroundColor: c.sky }]}>
          {query ? 'No decks found.' : 'Create a deck here or turn notes into cards in Create.'}
        </Text>
      )}
      {decks && <DeckList decks={decks} refresh={refresh} />}
    </Page>
  );
}
