import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { getBuddySpec, type ExplorerAvatarId } from '@/constants/buddies';
import { STITCH_IMAGES } from '@/constants/stitch-images';
import { useAppStore } from '@/store/useAppStore';
import {
  clay,
  getDyslexiaTextStyle,
  getThemePalette,
  radius,
  spacing,
  touchTarget,
  typography,
} from '@/theme/tokens';

export type BuddyHintBubbleProps = {
  buddyId?: ExplorerAvatarId;
  message?: string;
  compact?: boolean;
  accessibilityLabel?: string;
  onPress?: () => void;
};

/**
 * Reusable circular 3D buddy badge + encouraging speech bubble for activity screens.
 * Honors Calm Focus Mode, dyslexia spacing, and >= 56px touch targets when pressable.
 */
export function BuddyHintBubble({
  buddyId = 'jiggy',
  message,
  compact = false,
  accessibilityLabel,
  onPress,
}: BuddyHintBubbleProps) {
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const dyslexiaSpacing = useAppStore((s) => s.dyslexiaSpacing);
  const theme = getThemePalette(calmFocusMode);
  const buddy = getBuddySpec(buddyId);
  const badgeSize = compact ? touchTarget.min : 64;
  const displayMsg = message ?? buddy.cheer;

  const avatar = (
    <View
      style={[
        styles.avatarRing,
        {
          width: badgeSize,
          height: badgeSize,
          borderRadius: badgeSize / 2,
          backgroundColor: buddy.accentBg(theme),
          borderColor: buddy.accentLip(theme),
          boxShadow: calmFocusMode ? undefined : clay.buttonShadow,
        },
      ]}
    >
      <Image
        source={STITCH_IMAGES[buddy.stickerKey]}
        style={styles.avatarImg}
        contentFit="cover"
      />
    </View>
  );

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? `Ask ${buddy.name} for a hint`}
        onPress={onPress}
        style={({ pressed }) => [
          styles.row,
          { opacity: pressed ? 0.85 : 1, minHeight: touchTarget.min },
        ]}
      >
        {avatar}
        {!compact ? (
          <View
            style={[
              styles.bubble,
              {
                backgroundColor: theme.surface,
                borderColor: buddy.accentLip(theme),
                boxShadow: calmFocusMode ? undefined : clay.cardShadow,
              },
            ]}
          >
            <Text style={[typography.caption, { color: theme.textMuted }]}>
              {buddy.name}
            </Text>
            <Text
              style={[
                typography.bodyBold,
                getDyslexiaTextStyle(dyslexiaSpacing, 22),
                { color: theme.text },
              ]}
            >
              {displayMsg}
            </Text>
          </View>
        ) : null}
      </Pressable>
    );
  }

  return (
    <View style={styles.row} accessible accessibilityLabel={`${buddy.name}: ${displayMsg}`}>
      {avatar}
      {!compact ? (
        <View
          style={[
            styles.bubble,
            {
              backgroundColor: theme.surface,
              borderColor: buddy.accentLip(theme),
              boxShadow: calmFocusMode ? undefined : clay.cardShadow,
            },
          ]}
        >
          <Text style={[typography.caption, { color: theme.textMuted }]}>
            {buddy.name}
          </Text>
          <Text
            style={[
              typography.bodyBold,
              getDyslexiaTextStyle(dyslexiaSpacing, 22),
              { color: theme.text },
            ]}
          >
            {displayMsg}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  avatarRing: {
    borderWidth: 3,
    overflow: 'hidden',
    flexShrink: 0,
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  bubble: {
    flex: 1,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    borderWidth: 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: 2,
  },
});
