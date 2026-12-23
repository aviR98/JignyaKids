import { Image } from 'expo-image';
import { useEffect } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { AppIcon } from '@/components/app-icon';
import { ClayButton } from '@/components/clay-button';
import { ConfettiBurst } from '@/components/confetti-burst';
import { getBuddySpec, type ExplorerAvatarId } from '@/constants/buddies';
import { STITCH_IMAGES } from '@/constants/stitch-images';
import { useAppStore } from '@/store/useAppStore';
import {
  clay,
  getDyslexiaTextStyle,
  getThemePalette,
  motion,
  radius,
  spacing,
  typography,
} from '@/theme/tokens';

export type GentleCelebrationOverlayProps = {
  visible: boolean;
  buddyId?: ExplorerAvatarId;
  title?: string;
  message?: string;
  starsEarned?: number;
  wonderStars?: 1 | 2 | 3;
  stickerName?: string;
  ctaLabel?: string;
  onContinue: () => void;
};

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

function AnimatedStar({
  index,
  filled,
  large,
  visible,
  reduced,
}: {
  index: number;
  filled: boolean;
  large?: boolean;
  visible: boolean;
  reduced: boolean;
}) {
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const theme = getThemePalette(calmFocusMode);
  const scale = useSharedValue(reduced ? 1 : 0.9);
  const opacity = useSharedValue(reduced ? 1 : 0);

  useEffect(() => {
    if (!visible) {
      cancelAnimation(scale);
      cancelAnimation(opacity);
      scale.set(reduced ? 1 : 0.9);
      opacity.set(reduced ? 1 : 0);
      return;
    }
    if (reduced) {
      scale.set(1);
      opacity.set(1);
      return;
    }
    opacity.set(withDelay(index * 70, withTiming(1, { duration: motion.fastMs, easing: EASE_OUT })));
    scale.set(withDelay(index * 70, withSpring(1, motion.toyBounce)));
    return () => {
      cancelAnimation(scale);
      cancelAnimation(opacity);
    };
  }, [visible, reduced, index, scale, opacity]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ scale: scale.get() }],
  }));

  const dim = large ? 64 : 56;
  return (
    <Animated.View
      style={[
        styles.starCircle,
        animStyle,
        {
          width: dim,
          height: dim,
          borderRadius: dim / 2,
          backgroundColor: filled ? theme.primarySoft : theme.surfaceMuted,
          borderColor: filled ? theme.primaryLip : theme.borderSubtle,
        },
      ]}
    >
      <AppIcon
        name="star"
        size={large ? 36 : 28}
        color={filled ? theme.primary : theme.borderSubtle}
      />
    </Animated.View>
  );
}

/**
 * Stitch Screen 23: Lightweight in-flow Gentle Celebration Modal Overlay.
 * Zero red states, zero ads, honors Calm Focus & Reduce Motion.
 */
export function GentleCelebrationOverlay({
  visible,
  buddyId = 'jiggy',
  title = 'Great job!',
  message,
  starsEarned,
  wonderStars = 3,
  stickerName,
  ctaLabel = 'Continue Trail',
  onContinue,
}: GentleCelebrationOverlayProps) {
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const dyslexiaSpacing = useAppStore((s) => s.dyslexiaSpacing);
  const systemReduced = useReducedMotion();
  const reduced = calmFocusMode || systemReduced;
  const theme = getThemePalette(calmFocusMode);
  const buddy = getBuddySpec(buddyId);

  const cardScale = useSharedValue(reduced ? 1 : 0.94);
  const cardOpacity = useSharedValue(reduced ? 1 : 0);

  useEffect(() => {
    if (!visible) {
      cancelAnimation(cardScale);
      cancelAnimation(cardOpacity);
      return;
    }
    if (reduced) {
      cardScale.set(1);
      cardOpacity.set(1);
      return;
    }
    cardOpacity.set(withTiming(1, { duration: motion.fastMs, easing: EASE_OUT }));
    cardScale.set(withSpring(1, motion.toyBounce));
    return () => {
      cancelAnimation(cardScale);
      cancelAnimation(cardOpacity);
    };
  }, [visible, reduced, cardScale, cardOpacity]);

  const cardStyle = useAnimatedStyle(() => ({
    opacity: cardOpacity.get(),
    transform: [{ scale: cardScale.get() }],
  }));

  const bodyText =
    message ??
    (starsEarned
      ? `You earned ${starsEarned} Wonder Stars with ${buddy.name}!`
      : buddy.cheer);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onContinue}
    >
      <View style={[styles.backdrop, { backgroundColor: theme.scrim }]}>
        <Animated.View
          accessibilityViewIsModal
          style={[
            styles.card,
            cardStyle,
            {
              backgroundColor: theme.canvasWarm,
              borderColor: theme.primaryLip,
              borderBottomWidth: clay.lipDepthTrail,
              boxShadow: calmFocusMode ? undefined : clay.modalShadow,
            },
          ]}
        >
          <ConfettiBurst active={visible && !reduced} />

          <View style={styles.starsRow}>
            <AnimatedStar index={0} filled={wonderStars >= 1} visible={visible} reduced={reduced} />
            <AnimatedStar index={1} filled={wonderStars >= 2} large visible={visible} reduced={reduced} />
            <AnimatedStar index={2} filled={wonderStars >= 3} visible={visible} reduced={reduced} />
          </View>

          <View
            style={[
              styles.buddyFrame,
              {
                backgroundColor: buddy.accentBg(theme),
                borderColor: theme.surface,
                boxShadow: calmFocusMode ? undefined : clay.buttonShadow,
              },
            ]}
          >
            <Image
              source={buddy.id === 'jiggy' ? STITCH_IMAGES.jiggyVictory : STITCH_IMAGES[buddy.stickerKey]}
              style={styles.buddyImg}
              contentFit="cover"
            />
          </View>

          <Text
            style={[
              typography.display,
              getDyslexiaTextStyle(dyslexiaSpacing, 38),
              { color: theme.text, textAlign: 'center' },
            ]}
          >
            {title}
          </Text>

          <Text
            style={[
              typography.bodyLg,
              getDyslexiaTextStyle(dyslexiaSpacing, 26),
              { color: theme.textMuted, textAlign: 'center' },
            ]}
          >
            {bodyText}
          </Text>

          {stickerName ? (
            <View
              style={[
                styles.stickerPill,
                { backgroundColor: theme.magicSoft, borderColor: theme.magic },
              ]}
            >
              <AppIcon name="sparkle" size={16} color={theme.magic} />
              <Text style={[typography.labelMd, { color: theme.magicSoftText }]}>
                Unlocked: {stickerName}
              </Text>
            </View>
          ) : null}

          <ClayButton
            testID="celebration-continue-btn"
            variant="success"
            size="lg"
            icon="arrowRight"
            iconPosition="right"
            label={ctaLabel}
            fullWidth
            onPress={onContinue}
          />
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    borderWidth: 2,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.md,
    position: 'relative',
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.md,
  },
  starCircle: {
    borderWidth: 2,
    borderBottomWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buddyFrame: {
    width: 124,
    height: 124,
    borderRadius: 62,
    borderWidth: 4,
    overflow: 'hidden',
  },
  buddyImg: {
    width: '100%',
    height: '100%',
  },
  stickerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.full,
    borderWidth: 1.5,
  },
});
