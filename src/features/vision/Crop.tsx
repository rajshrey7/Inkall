import copyright from './wordlist-notice.json';
import { useState } from 'react';
import { Image, Pressable, Text, View, Switch } from 'react-native';
import { Action, c, s, Field } from '../../ui/kit';
import { selection, type Rect, type Point } from './service';

type Props = {
  preview: string;
  read: (area: Rect, single: boolean, vocabulary: string) => void;
  ai: boolean | undefined;
  toggleAI: (v: boolean) => void;
};
function Marks({ points }: { points: Point[] }) {
  const area = selection(points);
  if (!points.length) return null;
  if (!area)
    return (
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: `${points[0].x * 100}%`,
          top: `${points[0].y * 100}%`,
          marginLeft: -6,
          marginTop: -6,
          width: 12,
          height: 12,
          borderRadius: 6,
          backgroundColor: c.lime,
          borderColor: c.ink,
          borderWidth: 2,
        }}
      />
    );
  const [x, y, r, b] = area;
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: `${x * 100}%`,
        top: `${y * 100}%`,
        width: `${(r - x) * 100}%`,
        height: `${(b - y) * 100}%`,
        borderWidth: 2,
        borderColor: c.pine,
        backgroundColor: 'rgba(115,220,144,0.15)',
      }}
    />
  );
}
function Sheet({ preview, points, tap }: { preview: string; points: Point[]; tap: (p: Point) => void }) {
  const [ratio, resize] = useState(0);
  const [box, measure] = useState({ width: 0, height: 0 });
  return (
    <Pressable
      accessibilityLabel="Select two opposite corners of the writing"
      style={{ width: '100%', aspectRatio: ratio || 0.8, backgroundColor: c.line }}
      onLayout={(e) => measure(e.nativeEvent.layout)}
      onPress={({ nativeEvent: e }) => {
        if (ratio && box.width && box.height)
          tap({
            x: Math.max(0, Math.min(1, e.locationX / box.width)),
            y: Math.max(0, Math.min(1, e.locationY / box.height)),
          });
      }}
    >
      <Image
        pointerEvents="none"
        resizeMode="stretch"
        style={{ width: '100%', height: '100%' }}
        source={{ uri: 'data:image/jpeg;base64,' + preview }}
        onLoad={({ nativeEvent: { source } }) => resize(source.width / source.height)}
      />
      <Marks points={points} />
    </Pressable>
  );
}
function RegionLabel({ points, reset }: { points: Point[]; reset: () => void }) {
  const rect = selection(points);
  return (
    <View style={s.spread}>
      <Text style={[s.title, { flex: 1 }]}>
        {points.length === 1
          ? 'Tap the opposite corner'
          : !rect
            ? 'Too small. Try again.'
            : points.length
              ? 'Selected area'
              : 'Whole page'}
      </Text>
      <Action title="Reset" tone="plain" onPress={reset} />
    </View>
  );
}
function Credits() {
  const [open, set] = useState(false);
  return (
    <>
      <Action
        title={open ? 'Hide credits' : 'English dictionary credits'}
        tone="plain"
        onPress={() => set(!open)}
      />
      {open && <Text style={s.hint}>{copyright}</Text>}
    </>
  );
}
function Hints({
  ai,
  toggleAI,
  vocabulary,
  edit,
}: Pick<Props, 'ai' | 'toggleAI'> & { vocabulary: string; edit: (v: string) => void }) {
  return (
    <>
      <Text style={s.title}>Page context</Text>
      <Text style={s.hint}>
        Optional · Enter a subject and difficult terms to guide spelling. Numbers still need checking.
      </Text>
      <Field
        value={vocabulary}
        onChangeText={edit}
        maxLength={220}
        accessibilityLabel="Subject and vocabulary"
        placeholder="e.g. Geology, feldspar, quartz"
        autoCorrect={false}
      />
      {ai === undefined ? (
        <Text style={s.hint}>For extra spelling help, install On-device AI in Create before scanning.</Text>
      ) : (
        <View style={s.spread}>
          <Text style={s.text}>Use offline AI for spelling</Text>
          <Switch
            accessibilityLabel="Use offline AI for spelling"
            value={ai}
            onValueChange={toggleAI}
            trackColor={{ true: c.pine }}
          />
        </View>
      )}
    </>
  );
}
export function Crop({ preview, read, ai, toggleAI }: Props) {
  const [vocabulary, edit] = useState('');
  const [points, set] = useState<Point[]>([]);
  const [single, toggle] = useState(false);
  const rect = selection(points);
  return (
    <View style={s.col}>
      <Text style={s.hint}>
        Tap two opposite corners around one column. Leave out the binding, desk and nearby pages.
      </Text>
      <Sheet
        preview={preview}
        points={points}
        tap={(p) => set((old) => (old.length === 1 ? [old[0], p] : [p]))}
      />
      <RegionLabel points={points} reset={() => set([])} />
      <View style={s.spread}>
        <Text style={s.text}>Single word or line</Text>
        <Switch
          accessibilityLabel="Single word or line"
          value={single}
          onValueChange={toggle}
          trackColor={{ true: c.pine }}
        />
      </View>
      <Text style={s.hint}>
        For word suggestions, select one handwritten word and turn on Single word or line.
      </Text>
      <Hints ai={ai} toggleAI={toggleAI} vocabulary={vocabulary} edit={edit} />
      <Action
        title={single ? 'Read selection' : 'Find and read lines'}
        disabled={!rect}
        onPress={() => rect && read(rect, single, vocabulary)}
      />
      <Credits />
    </View>
  );
}
