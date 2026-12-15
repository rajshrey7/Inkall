import { ExamWeek } from './ExamWeek';
import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { CalendarDays, Layers, Play } from 'lucide-react-native';
import { usePlanner } from '../features/review/usePlanner';
import { countdown } from '../features/exams/calendar';
import { Loading, Action, Notice, Page, Section, useSkin } from './kit';

type Data = NonNullable<ReturnType<typeof usePlanner>['data']>;
function Metric({ title, value }: { title: string; value: string | number }) {
  const { s } = useSkin();
  return (
    <View style={{ flex: 1, gap: 2 }}>
      <Text style={s.h2}>{value}</Text>
      <Text style={s.hint}>{title}</Text>
    </View>
  );
}
function Forecast({ deck, stats, queue, total, examDate }: Data['plans'][number]) {
  const { c, s } = useSkin();
  const pct = stats.projected === null ? null : Math.round(stats.projected * 100);
  const Icon = examDate ? CalendarDays : Layers;
  return (
    <View style={s.panel}>
      <View style={s.row}>
        <Icon color={c.pine} size={21} />
        <Text style={[s.h2, { flex: 1 }]}>{deck.name}</Text>
        <Text style={s.label}>{queue.length} ready</Text>
      </View>
      {examDate ? (
        <>
          <Text
            style={[
              s.title,
              { backgroundColor: stats.final ? c.rose : c.lime, padding: 10, borderRadius: 12 },
            ]}
          >
            {countdown(+examDate)} · {examDate.toLocaleDateString()}
          </Text>
          <View style={s.spread}>
            <Metric title={stats.final ? 'Left' : 'Cards/day'} value={stats.budget} />
            <Metric title="Weak" value={stats.weak} />
            <Metric title="Recall" value={pct === null ? '—' : pct + '%'} />
          </View>
          {pct !== null && (
            <View style={{ height: 7, backgroundColor: c.line, borderRadius: 7 }}>
              <View style={{ height: 7, width: `${pct}%`, backgroundColor: c.pine, borderRadius: 7 }} />
            </View>
          )}
          <Text style={s.hint}>
            {stats.final
              ? 'Final 48 hours. Focus on at-risk cards you’ve already studied.'
              : pct === null
                ? 'Review a card to estimate recall.'
                : 'Estimated exam-day recall for studied cards without more practice.'}
          </Text>
        </>
      ) : (
        <Text style={s.hint}>
          {total} active ·{' '}
          {deck.examDate
            ? 'Exam passed. Regular reviews resumed.'
            : 'Regular reviews · up to 10 new cards a day'}
        </Text>
      )}
    </View>
  );
}
function Limit({ value, change }: { value: number; change: (n: number) => void }) {
  const { s } = useSkin();
  return (
    <View style={s.panel}>
      <Text style={s.title}>Daily limit per exam deck</Text>
      <View style={s.spread}>
        {[10, 25, 50, 100].map((n) => (
          <Action
            key={n}
            title={String(n)}
            tone={value === n ? 'primary' : 'soft'}
            onPress={() => change(n)}
          />
        ))}
      </View>
      <Text style={s.hint}>
        Short follow-up reviews and the final 48 hours can go over this limit. A weak card has more than a 40%
        estimated chance of being forgotten by the exam.
      </Text>
    </View>
  );
}
export default function PlanScreen() {
  const { c, s } = useSkin();
  const { data, change, error, refresh } = usePlanner();
  return (
    <Page>
      <Text style={s.h1}>Revision plan</Text>
      <Notice message={error} />
      {!!error && <Action title="Try again" onPress={refresh} />}
      {!data && !error && <Loading label="Planning your reviews…" />}
      {data && (
        <>
          <View style={[s.panel, { backgroundColor: c.sky }]}>
            <Text style={s.label}>Ready now</Text>
            <Text style={s.h1}>
              {data.ids.length} {data.ids.length === 1 ? 'card' : 'cards'}
            </Text>
            <Action
              icon={data.ids.length ? Play : Layers}
              title={data.ids.length ? 'Go to Today' : 'Open decks'}
              onPress={() => router.navigate(data.ids.length ? '/' : '/decks')}
            />
          </View>
          <ExamWeek plans={data.plans} />
          <Section title="By deck" />
          {!data.plans.some((p) => p.examDate) && (
            <Text style={s.hint}>
              Open a deck and set its exam date to see a forecast and prioritize weak cards.
            </Text>
          )}
          {data.plans.map((p) => (
            <Forecast key={p.deck.id} {...p} />
          ))}
          <Limit value={data.limit} change={change} />
        </>
      )}
    </Page>
  );
}
