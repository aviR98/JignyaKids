import { Image } from 'expo-image';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import {
  getCharacterConfig,
  type BuddyAnimState,
  type CharacterId,
} from '@/characters/characterConfig';
import { STITCH_IMAGES, type StitchImageKey } from '@/constants/stitch-images';
import { useAppStore } from '@/store/useAppStore';
import { clay, getThemePalette } from '@/theme/tokens';

export type BuddyLottieFallbackProps = {
  characterId: CharacterId;
  animation?: BuddyAnimState;
  size?: number;
  calmFocus?: boolean;
  borderColor?: string;
  backgroundColor?: string;
  onTap?: () => void;
  testID?: string;
};

const EASE_IN_OUT = Easing.bezier(0.77, 0, 0.175, 1);

function resolveFallbackKey(characterId: CharacterId, anim: BuddyAnimState): StitchImageKey {
  if (characterId === 'jiggy') {
    if (anim === 'victory') return 'jiggyVictory';
    if (anim === 'sleepy_calm') return 'jiggySleepy';
    if (anim === 'hint') return 'jiggyHint';
  }
  return getCharacterConfig(characterId).fallbackStickerKey;
}

/**
 * 2D claymorphic fallback renderer (renders static sticker with optional pulse
 * since Lottie isn't wired yet) used when:
 * - WebGL fails or is unavailable on a device,
 * - Procedural 3D is gated off and no GLB modelUrl is supplied yet, or
 * - Screens outside Pet Room / Dev Showcase (such as victory.tsx) show a buddy.
 * Honors Calm Focus Mode and OS Reduce Motion.
 */
export function BuddyLottieFallback({
  characterId,
  animation = 'idle',
  size = 156,
  calmFocus,
  borderColor,
  backgroundColor,
  onTap,
  testID,
}: BuddyLottieFallbackProps) {
  const storeCalm = useAppStore((s) => s.calmFocusMode);
  const systemReduced = useReducedMotion();
  const effectiveCalm = calmFocus ?? storeCalm;
  const reduced = effectiveCalm || systemReduced;
  const theme = getThemePalette(effectiveCalm);
  const config = getCharacterConfig(characterId);

  const bobY = useSharedValue(0);
  const rotDeg = useSharedValue(0);
  const scale = useSharedValue(1);

  useEffect(() => {
    cancelAnimation(bobY);
    cancelAnimation(rotDeg);
    cancelAnimation(scale);
    bobY.set(0);
    rotDeg.set(0);
    scale.set(1);

    if (reduced) {
      if (animation === 'victory') {
        // Calm Focus: single soft glow/scale pulse instead of energetic bounce.
        scale.set(
          withSequence(
            withTiming(1.04, { duration: 480, easing: EASE_IN_OUT }),
            withTiming(1, { duration: 480, easing: EASE_IN_OUT }),
          ),
        );
      }
      return;
    }

    switch (animation) {
      case 'tap_react':
        scale.set(
          withSequence(
            withTiming(1.09, { duration: 130 }),
            withSpring(1, { duration: 280, dampingRatio: 0.6 }),
          ),
        );
        bobY.set(
          withSequence(
            withTiming(-12, { duration: 160, easing: EASE_IN_OUT }),
            withTiming(0, { duration: 220, easing: EASE_IN_OUT }),
          ),
        );
        break;
      case 'hint':
        rotDeg.set(
          withSequence(
            withTiming(-6, { duration: 260, easing: EASE_IN_OUT }),
            withTiming(6, { duration: 420, easing: EASE_IN_OUT }),
            withTiming(0, { duration: 260, easing: EASE_IN_OUT }),
          ),
        );
        break;
      case 'victory':
        bobY.set(
          withRepeat(
            withSequence(
              withTiming(-10, { duration: 260, easing: EASE_IN_OUT }),
              withTiming(0, { duration: 260, easing: EASE_IN_OUT }),
            ),
            -1,
            false,
          ),
        );
        break;
      case 'sleepy_calm':
        bobY.set(
          withRepeat(
            withSequence(
              withTiming(-3, { duration: 1800, easing: EASE_IN_OUT }),
              withTiming(0, { duration: 1800, easing: EASE_IN_OUT }),
            ),
            -1,
            false,
          ),
        );
        break;
      case 'idle':
      default:
        bobY.set(
          withRepeat(
            withSequence(
              withTiming(-4, { duration: 1400, easing: EASE_IN_OUT }),
              withTiming(0, { duration: 1400, easing: EASE_IN_OUT }),
            ),
            -1,
            false,
          ),
        );
        break;
    }

    return () => {
      cancelAnimation(bobY);
      cancelAnimation(rotDeg);
      cancelAnimation(scale);
    };
  }, [animation, reduced, bobY, rotDeg, scale]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: bobY.get() },
      { rotate: `${rotDeg.get()}deg` },
      { scale: scale.get() },
    ],
  }));

  const frameDim = Math.max(88, size);
  const frame = (
    <Animated.View
      style={[
        styles.frame,
        animStyle,
        {
          width: frameDim,
          height: frameDim,
          borderRadius: frameDim / 2,
          borderColor: borderColor ?? (animation === 'sleepy_calm' ? theme.bedtimeEnd : theme.surface),
          backgroundColor:
            backgroundColor ?? (animation === 'sleepy_calm' ? theme.bedtimeSurface : theme.primarySoft),
          boxShadow: effectiveCalm ? undefined : clay.buttonShadow,
        },
      ]}
    >
      <Image
        source={STITCH_IMAGES[resolveFallbackKey(characterId, animation)]}
        style={styles.img}
        contentFit="cover"
        transition={180}
      />
    </Animated.View>
  );

  if (onTap) {
    return (
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={`${config.name} the ${config.species}. Tap to say hello!`}
        onPress={onTap}
        style={styles.tapTarget}
      >
        {frame}
      </Pressable>
    );
  }

  return (
    <View
      testID={testID}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${config.name} the ${config.species}, ${animation}`}
      style={styles.tapTarget}
    >
      {frame}
    </View>
  );
}

const styles = StyleSheet.create({
  tapTarget: {
    minWidth: 88,
    minHeight: 88,
    alignItems: 'center',
    justifyContent: 'center',
  },
  frame: {
    borderWidth: 5,
    overflow: 'hidden',
    padding: 3,
  },
  img: {
    width: '100%',
    height: '100%',
    borderRadius: 9999,
  },
});
