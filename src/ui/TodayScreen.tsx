import { NotePreview } from '../features/generation/NotePreview';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function TodayScreen() {
  return (
    <SafeAreaView style={styles.page}>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.brand}>Inkall</Text>
        <Text accessibilityRole="header" style={styles.title}>
          Today
        </Text>
        <View style={styles.section}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>
            Your review plan
          </Text>
          <Text style={styles.description}>
            Your flashcards will appear here when they’re ready to review.
          </Text>
        </View>
        <NotePreview />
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
