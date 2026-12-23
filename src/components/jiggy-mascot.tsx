import { Image } from 'expo-image';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { STITCH_IMAGES, type StitchImageKey } from '@/constants/stitch-images';
import { useAppStore } from '@/store/useAppStore';
import {
  clay,
  getDyslexiaTextStyle,
  getThemePalette,
  radius,
  spacing,
  typography,
} from '@/theme/tokens';

export type JiggyMood =
  | 'curious'
  | 'happy'
  | 'celebrate'
  | 'sleepy'
  | 'hint'
  | 'crayon'
  | 'grad'
  | 'headphones';

export type JiggyMascotProps = {
  mood?: JiggyMood;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  message?: string;
  circular?: boolean;
};

const MOOD_IMAGE: Record<JiggyMood, StitchImageKey> = {
  curious: 'jiggyHint',
  happy: 'jiggyHappy',
  celebrate: 'jiggyVictory',
  sleepy: 'jiggySleepy',
  hint: 'jiggyHint',
  crayon: 'jiggyCrayon',
  grad: 'jiggyGrad',
  headphones: 'jiggyHeadphones',
};

const PIXEL_SIZE = {
  sm: 84,
  md: 120,
  lg: 168,
  xl: 210,
} as const;

const EASE_IN_OUT = Easing.bezier(0.77, 0, 0.175, 1);

/**
 * Renders the 3D claymorphic Jiggy baby fox illustrations with UI-thread
 * breathing/celebration motion, proper cleanup, and Calm Focus support.
 */
export function JiggyMascot({
  mood = 'curious',
  size = 'md',
  message,
  circular = false,
}: JiggyMascotProps) {
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const dyslexiaSpacing = useAppStore((s) => s.dyslexiaSpacing);
  const systemReduced = useReducedMotion();
  const reduced = calmFocusMode || systemReduced;
  const theme = getThemePalette(calmFocusMode);
  const dim = PIXEL_SIZE[size];

  const bobY = useSharedValue(0);

  useEffect(() => {
    if (reduced) {
      cancelAnimation(bobY);
      bobY.set(0);
      return;
    }

    if (mood === 'celebrate') {
      bobY.set(
        withRepeat(
          withSequence(
            withTiming(-8, { duration: 240, easing: EASE_IN_OUT }),
            withTiming(0, { duration: 240, easing: EASE_IN_OUT }),
          ),
          -1,
          false,
        ),
      );
    } else if (mood === 'sleepy') {
      bobY.set(
        withRepeat(
          withSequence(
            withTiming(-3, { duration: 1500, easing: EASE_IN_OUT }),
            withTiming(0, { duration: 1500, easing: EASE_IN_OUT }),
          ),
          -1,
          false,
        ),
      );
    } else {
      bobY.set(
        withRepeat(
          withSequence(
            withTiming(-4, { duration: 1200, easing: EASE_IN_OUT }),
            withTiming(0, { duration: 1200, easing: EASE_IN_OUT }),
          ),
          -1,
          false,
        ),
      );
    }

    return () => {
      cancelAnimation(bobY);
    };
  }, [mood, reduced, bobY]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: bobY.get() }],
  }));

  const isSleepy = mood === 'sleepy';
  const imgSource = STITCH_IMAGES[MOOD_IMAGE[mood]];

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={
        message
          ? `Jiggy the baby fox. ${message}`
          : `Jiggy the baby fox looking ${mood}`
      }
      style={styles.container}
    >
      <Animated.View
        style={[
          styles.frame,
          animStyle,
          {
            width: dim,
            height: dim,
            borderRadius: circular ? dim / 2 : radius.xl,
            borderColor: isSleepy ? theme.bedtimeEnd : theme.surface,
            backgroundColor: isSleepy ? theme.bedtimeSurface : theme.primarySoft,
            boxShadow: calmFocusMode ? undefined : clay.buttonShadow,
          },
        ]}
      >
        <Image
          source={imgSource}
          style={{ width: '100%', height: '100%' }}
          contentFit="cover"
          transition={180}
        />
      </Animated.View>

      {message ? (
        <View
          style={[
            styles.bubble,
            {
              backgroundColor: isSleepy ? theme.bedtimeSurface : theme.surface,
              borderColor: isSleepy ? theme.bedtimeEnd : theme.borderSubtle,
              boxShadow: calmFocusMode ? undefined : clay.cardShadow,
            },
          ]}
        >
          <Text
            style={[
              typography.bodyBold,
              getDyslexiaTextStyle(dyslexiaSpacing, 22),
              styles.bubbleText,
              { color: isSleepy ? theme.bedtimeText : theme.text },
            ]}
          >
            {message}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  frame: {
    overflow: 'hidden',
    borderWidth: 4,
    borderCurve: 'continuous',
  },
  bubble: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    borderWidth: 2,
    maxWidth: 330,
  },
  bubbleText: {
    textAlign: 'center',
  },
});
