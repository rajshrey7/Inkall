import { useState, useEffect, type ReactNode } from 'react';
import { Animated, PanResponder, Pressable, Text } from 'react-native';
import { useSkin } from '../../ui/kit';
import * as Haptics from 'expo-haptics';
export function Flip({ shown, show, children }: { shown: boolean; show: () => void; children: ReactNode }) {
  const { s } = useSkin();
  const [turn] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (shown)
      Animated.sequence([
        Animated.timing(turn, { toValue: 0, duration: 95, useNativeDriver: true }),
        Animated.spring(turn, { toValue: 1, overshootClamping: true, useNativeDriver: true }),
      ]).start();
  }, [shown, turn]);
  function reveal() {
    if (!shown) {
      void Haptics.selectionAsync().catch(() => {});
      show();
    }
  }
  const gestures = PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) =>
      !shown && Math.abs(g.dx) > 16 && Math.abs(g.dx) > Math.abs(g.dy) * 2,
    onPanResponderRelease: (_, g) => {
      if (Math.abs(g.dx) > 48) reveal();
    },
  });
  return (
    <Animated.View
      {...gestures.panHandlers}
      style={{
        transform: [
          { perspective: 900 },
          { rotateY: turn.interpolate({ inputRange: [0, 1], outputRange: ['82deg', '0deg'] }) },
        ],
      }}
    >
      <Pressable disabled={shown} accessibilityRole="button" onPress={reveal}>
        {children}
        {!shown && (
          <Text style={[s.hint, { textAlign: 'center', marginTop: 10 }]}>Tap or swipe to reveal</Text>
        )}
      </Pressable>
    </Animated.View>
  );
}
