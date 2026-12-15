import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { CalendarDays, X } from 'lucide-react-native';
import { Text, View } from 'react-native';
import type { DeckSummary } from '../../db/repositories';
import { Action, IconButton, useSkin } from '../../ui/kit';
import { deckService } from '../decks';
import type { useMutation } from '../decks/useDecks';
import { countdown, examTime, daysLeft } from './calendar';

export function ExamPicker({ deck, change }: { deck: DeckSummary; change: ReturnType<typeof useMutation> }) {
  const { s } = useSkin();
  const when = deck.examDate;
  function save(exam: number | null) {
    return change.perform(() => deckService.setExam(deck.id, exam));
  }
  function open() {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    DateTimePickerAndroid.open({
      mode: 'date',
      minimumDate: tomorrow,
      value: new Date(Math.max(when ?? 0, +tomorrow)),
      onValueChange: (_, date) => save(examTime(date)),
    });
  }
  return (
    <View style={s.spread}>
      <View style={{ flex: 1 }}>
        <Action
          icon={CalendarDays}
          tone="plain"
          disabled={change.busy}
          onPress={open}
          title={when ? countdown(when) + ' · ' + new Date(when).toLocaleDateString() : 'Set exam date'}
        />
      </View>
      {!!when && <IconButton title="Clear exam date" icon={X} onPress={() => save(null)} />}
    </View>
  );
}
export function NextExam({ decks }: { decks: DeckSummary[] }) {
  const { c, s } = useSkin();
  const now = new Date();
  const next = decks
    .filter((d) => d.examDate && daysLeft(d.examDate, now) >= 0)
    .sort((a, b) => Number(a.examDate) - Number(b.examDate))[0];
  if (!next?.examDate) return null;
  return (
    <View style={[s.row, { backgroundColor: c.lime, padding: 13, borderRadius: 16 }]}>
      <CalendarDays size={20} color={c.pine} />
      <Text numberOfLines={1} style={[s.title, { flex: 1 }]}>
        {next.name}
      </Text>
      <Text style={s.hint}>{countdown(next.examDate)}</Text>
    </View>
  );
}
