import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useAppStore } from '@/store/useAppStore';
import { getThemePalette } from '@/theme/tokens';

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

function ConfettiPiece({ index, active }: { index: number; active: boolean }) {
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const theme = getThemePalette(calmFocusMode);
  const colors = [
    theme.primary,
    theme.success,
    theme.play,
    theme.skyAccent,
    theme.magicAccent,
    theme.foxFur,
  ];
  const angle = (index / 12) * Math.PI * 2;
  const dist = 68 + (index % 3) * 26;
  const progress = useSharedValue(0);

  useEffect(() => {
    if (!active) {
      cancelAnimation(progress);
      progress.set(0);
      return;
    }
    progress.set(0);
    progress.set(withTiming(1, { duration: 900, easing: EASE_OUT }));
    return () => cancelAnimation(progress);
  }, [active, progress]);

  const style = useAnimatedStyle(() => {
    const p = progress.get();
    return {
      opacity: p === 0 ? 0 : Math.max(0, 1 - p * 0.9),
      transform: [
        { translateX: Math.cos(angle) * dist * p },
        { translateY: Math.sin(angle) * dist * p - 18 * (1 - p) },
        { scale: 0.6 + 0.5 * (1 - p * 0.4) },
      ],
    };
  });

  return (
    <Animated.View
      style={[
        styles.piece,
        style,
        { backgroundColor: colors[index % colors.length] },
      ]}
    />
  );
}

/**
 * UI-thread Reanimated confetti starburst honoring Calm Focus & Reduce Motion.
 */
export function ConfettiBurst({ active }: { active: boolean }) {
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const reduced = useReducedMotion();
  if (!active || calmFocusMode || reduced) return null;

  return (
    <View pointerEvents="none" style={styles.wrap}>
      {Array.from({ length: 12 }, (_, i) => (
        <ConfettiPiece key={i} index={i} active={active} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    width: 1,
    height: 1,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  piece: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: 6,
  },
});
