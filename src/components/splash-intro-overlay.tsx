import { Image } from 'expo-image';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/app-icon';
import { ClayButton } from '@/components/clay-button';
import { STITCH_IMAGES } from '@/constants/stitch-images';
import { useAppStore } from '@/store/useAppStore';
import {
  clay,
  getDyslexiaTextStyle,
  getThemePalette,
  motion,
  radius,
  spacing,
  touchTarget,
  typography,
} from '@/theme/tokens';

export type SplashIntroOverlayProps = {
  onFinish: () => void;
};

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

/**
 * Stitch Screen 0: Lightweight Reanimated Splash Intro overlay shown once per cold start.
 * Strictly honors Calm Focus Mode & OS Reduce Motion (static gentle fade when reduced).
 */
export function SplashIntroOverlay({ onFinish }: SplashIntroOverlayProps) {
  const insets = useSafeAreaInsets();
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const dyslexiaSpacing = useAppStore((s) => s.dyslexiaSpacing);
  const setCalmFocusMode = useAppStore((s) => s.setCalmFocusMode);
  const systemReduced = useReducedMotion();
  const reduced = calmFocusMode || systemReduced;
  const theme = getThemePalette(calmFocusMode);

  const [replayKey, setReplayKey] = useState(0);
  const iconScale = useSharedValue(reduced ? 1 : 0.9);
  const iconOpacity = useSharedValue(reduced ? 1 : 0);
  const wordY = useSharedValue(reduced ? 0 : 12);
  const progress = useSharedValue(reduced ? 1 : 0.08);
  const containerOpacity = useSharedValue(1);

  const dismiss = useCallback(() => {
    containerOpacity.set(
      withTiming(0, { duration: reduced ? 120 : 200, easing: EASE_OUT }),
    );
    setTimeout(onFinish, reduced ? 130 : 210);
  }, [containerOpacity, onFinish, reduced]);

  useEffect(() => {
    if (reduced) {
      iconScale.set(1);
      iconOpacity.set(1);
      wordY.set(0);
      progress.set(1);
      const t = setTimeout(dismiss, 750);
      return () => clearTimeout(t);
    }

    iconScale.set(0.9);
    iconOpacity.set(0);
    wordY.set(12);
    progress.set(0.08);

    iconOpacity.set(withTiming(1, { duration: motion.baseMs, easing: EASE_OUT }));
    iconScale.set(
      withSequence(
        withSpring(1.04, motion.toyBounce),
        withSpring(1, motion.claySpring),
      ),
    );
    wordY.set(withTiming(0, { duration: 280, easing: EASE_OUT }));
    progress.set(withTiming(1, { duration: 1500, easing: EASE_OUT }));

    const t = setTimeout(dismiss, 1800);
    return () => {
      clearTimeout(t);
      cancelAnimation(iconScale);
      cancelAnimation(iconOpacity);
      cancelAnimation(wordY);
      cancelAnimation(progress);
      cancelAnimation(containerOpacity);
    };
  }, [replayKey, reduced, iconScale, iconOpacity, wordY, progress, containerOpacity, dismiss]);

  const rootStyle = useAnimatedStyle(() => ({ opacity: containerOpacity.get() }));
  const heroStyle = useAnimatedStyle(() => ({
    opacity: iconOpacity.get(),
    transform: [{ scale: iconScale.get() }],
  }));
  const wordStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: wordY.get() }],
  }));
  const barStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: progress.get() }],
  }));

  return (
    <Animated.View
      style={[
        styles.root,
        rootStyle,
        {
          backgroundColor: theme.canvasWarm,
          paddingTop: insets.top + spacing.lg,
          paddingBottom: insets.bottom + spacing.lg,
        },
      ]}
    >
      {/* Top Compliance Pill */}
      <View
        style={[
          styles.topPill,
          { backgroundColor: theme.primarySoft, borderColor: theme.primaryLip },
        ]}
      >
        <AppIcon name="shield" size={16} color={theme.successTextOnLight} />
        <Text style={[typography.caption, { color: theme.primaryText }]}>
          Kid-Safe &amp; Ad-Free · Ages 2.5–9
        </Text>
      </View>

      {/* Center Hero Icon + Wordmark (tap to skip immediately) */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Tap to enter JignyaKids"
        onPress={dismiss}
        style={styles.center}
      >
        <View
          style={[
            styles.halo,
            { backgroundColor: theme.primarySoft },
          ]}
        />
        <Animated.View
          style={[
            styles.iconFrame,
            heroStyle,
            {
              backgroundColor: theme.surface,
              borderColor: theme.primaryLip,
              borderBottomWidth: clay.lipDepth,
              boxShadow: calmFocusMode ? undefined : clay.modalShadow,
            },
          ]}
        >
          <Image
            source={STITCH_IMAGES.splashBadge}
            style={styles.badgeImg}
            contentFit="cover"
          />
        </Animated.View>

        <Animated.View style={[styles.wordWrap, wordStyle]}>
          <Text
            style={[
              typography.displayLg,
              getDyslexiaTextStyle(dyslexiaSpacing, 46),
              { color: theme.text, textAlign: 'center' },
            ]}
          >
            JignyaKids
          </Text>
          <Text style={[typography.bodyLg, { color: theme.textMuted, textAlign: 'center' }]}>
            Play. Wonder. Grow Together.
          </Text>
        </Animated.View>

        <View
          style={[
            styles.progressTrack,
            { backgroundColor: theme.primarySoft, borderColor: theme.primaryLip },
          ]}
        >
          <Animated.View
            style={[
              styles.progressFill,
              barStyle,
              { backgroundColor: theme.primary },
            ]}
          />
        </View>
      </Pressable>

      {/* Bottom Controls (56dp+ targets matching Stitch 0) */}
      <View style={styles.footer}>
        <View style={styles.btnRow}>
          <ClayButton
            variant="primary"
            size="sm"
            icon="refresh"
            label="Replay Intro"
            onPress={() => setReplayKey((k) => k + 1)}
            style={{ flex: 1 }}
          />
          <ClayButton
            variant={calmFocusMode ? 'success' : 'surface'}
            size="sm"
            icon="calm"
            label={calmFocusMode ? 'Calm On' : 'Calm Motion'}
            onPress={() => setCalmFocusMode(!calmFocusMode)}
            style={{ flex: 1 }}
          />
        </View>
        <Text style={[typography.caption, { color: theme.textMuted, textAlign: 'center' }]}>
          100% Offline-ready · DPDP &amp; COPPA Safe
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFill,
    zIndex: 100,
    paddingHorizontal: spacing.lg,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  topPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.full,
    borderWidth: 2,
    minHeight: 36,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
    width: '100%',
    minHeight: touchTarget.jumbo * 4,
  },
  halo: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    opacity: 0.7,
  },
  iconFrame: {
    width: 176,
    height: 176,
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    borderWidth: 2,
    overflow: 'hidden',
  },
  badgeImg: {
    width: '100%',
    height: '100%',
  },
  wordWrap: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  progressTrack: {
    width: 210,
    height: 14,
    borderRadius: radius.full,
    borderWidth: 2,
    overflow: 'hidden',
    padding: 2,
  },
  progressFill: {
    width: '100%',
    height: '100%',
    borderRadius: radius.full,
    transformOrigin: 'left',
  },
  footer: {
    width: '100%',
    gap: spacing.sm + 4,
  },
  btnRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
});
