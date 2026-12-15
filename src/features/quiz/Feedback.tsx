import { useEffect, useState } from 'react';
import { Animated, Text } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useSkin } from '../../ui/kit';
export function Feedback({
  correct,
  answer,
  explanation,
}: {
  correct: boolean;
  answer: string;
  explanation: string;
}) {
  const { s, c } = useSkin();
  const [opacity] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(opacity, { toValue: 1, duration: 220, useNativeDriver: true }).start();
    void Haptics.notificationAsync(
      correct ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning,
    ).catch(() => {});
  }, [opacity, correct]);
  return (
    <Animated.View
      accessibilityLiveRegion="polite"
      style={[s.panel, { opacity, backgroundColor: correct ? c.mint : c.rose }]}
    >
      <Text style={s.title}>{correct ? 'Correct' : 'Answer · ' + answer}</Text>
      <Text style={s.text}>{explanation}</Text>
    </Animated.View>
  );
}
