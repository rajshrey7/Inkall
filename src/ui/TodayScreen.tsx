import { ReviewPlan } from '../features/review/ReviewPlan';
import { NotePreview } from '../features/generation/NotePreview';
import { Button, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DeckList, NewDeck } from '../features/decks/DeckList';
import { useDecks } from '../features/decks/useDecks';

export default function TodayScreen() {
  const { items: decks, error, refresh } = useDecks();
  return (
    <SafeAreaView style={styles.page}>
      <ScrollView
        contentContainerStyle={styles.body}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        <Text style={styles.brand}>Inkall</Text>
        <Text accessibilityRole="header" style={styles.title}>
          Today
        </Text>
        <View style={styles.section}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>
            Your review plan
          </Text>
          {error ? (
            <View>
              <Text accessibilityRole="alert" style={styles.description}>
                {error}
              </Text>
              <Button title="Reload decks" color="#31584D" onPress={refresh} />
            </View>
          ) : decks ? (
            <>
              {decks.length > 0 && <ReviewPlan decks={decks} />}
              <NewDeck refresh={refresh} />
              <DeckList decks={decks} refresh={refresh} />
            </>
          ) : (
            <Text style={styles.description}>Loading decks…</Text>
          )}
        </View>
        <NotePreview decks={decks} refresh={refresh} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#FAF8F1' },
  body: { paddingHorizontal: 24, paddingTop: 24, paddingBottom: 40 },
  brand: { fontSize: 20, fontWeight: '700', color: '#31584D' },
  title: { marginTop: 40, fontFamily: 'serif', fontSize: 48, color: '#182D27' },
  section: {
    gap: 8,
    marginTop: 24,
    borderTopWidth: 1,
    borderColor: '#C5CEC5',
    paddingVertical: 22,
  },
  sectionTitle: { fontSize: 19, fontWeight: '600', color: '#182D27' },
  description: {
    marginTop: 8,
    fontSize: 16,
    lineHeight: 24,
    color: '#485B53',
    maxWidth: 360,
  },
});
