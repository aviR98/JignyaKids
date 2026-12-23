import { Image } from 'expo-image';
import type { ComponentRef, RefObject } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import ViewShot from 'react-native-view-shot';

import { AppIcon } from '@/components/app-icon';
import { STITCH_IMAGES } from '@/constants/stitch-images';
import { useAppStore } from '@/store/useAppStore';
import { clay, getThemePalette, radius, spacing, typography } from '@/theme/tokens';

export type WeeklyCertificateHandle = ComponentRef<typeof ViewShot>;

export type WeeklyCertificateProps = {
  cardRef: RefObject<WeeklyCertificateHandle | null>;
  nickname: string;
  hideName?: boolean;
  phonicsWords: number;
  mathFacts: number;
  streakDays: number;
};

/**
 * PII-safe Weekly Mastery Certificate captured on-device via react-native-view-shot.
 * Only labels itself "PII-Safe" when the child's name is actually hidden.
 */
export function WeeklyCertificate({
  cardRef,
  nickname,
  hideName = true,
  phonicsWords,
  mathFacts,
  streakDays,
}: WeeklyCertificateProps) {
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const theme = getThemePalette(calmFocusMode);

  const heading = hideName
    ? "Little Explorer's Weekly Report!"
    : `${nickname.trim() || 'Little Explorer'}'s Weekly Report!`;

  return (
    <ViewShot
      ref={cardRef}
      options={{ format: 'png', quality: 1 }}
      style={[
        styles.certificate,
        {
          backgroundColor: theme.canvasWarm,
          borderColor: theme.primary,
          boxShadow: calmFocusMode ? undefined : clay.cardShadow,
        },
      ]}
    >
      <View style={[styles.badge, { backgroundColor: theme.primary }]}>
        <AppIcon name="certificate" size={16} color={theme.primaryText} />
        <Text style={[typography.caption, { color: theme.primaryText }]}>
          WEEKLY MASTERY REPORT
        </Text>
      </View>

      <View style={[styles.avatarWrap, { borderColor: theme.primaryLip }]}>
        <Image
          source={STITCH_IMAGES.jiggyGrad}
          style={{ width: '100%', height: '100%' }}
          contentFit="cover"
        />
      </View>

      <Text style={[typography.title, { color: theme.text, textAlign: 'center' }]}>
        {heading}
      </Text>

      <View style={styles.statsRow}>
        <View style={[styles.statPill, { backgroundColor: theme.skySoft, borderColor: theme.sky }]}>
          <Text style={[typography.heading, { color: theme.skySoftText, fontVariant: ['tabular-nums'] }]}>
            {phonicsWords}
          </Text>
          <Text style={[typography.caption, { color: theme.skySoftText, textAlign: 'center' }]}>
            Phonics Skills
          </Text>
        </View>
        <View style={[styles.statPill, { backgroundColor: theme.successSoft, borderColor: theme.success }]}>
          <Text style={[typography.heading, { color: theme.successSoftText, fontVariant: ['tabular-nums'] }]}>
            {mathFacts}
          </Text>
          <Text style={[typography.caption, { color: theme.successSoftText, textAlign: 'center' }]}>
            Math Facts
          </Text>
        </View>
        <View style={[styles.statPill, { backgroundColor: theme.playSoft, borderColor: theme.play }]}>
          <Text style={[typography.heading, { color: theme.playSoftText, fontVariant: ['tabular-nums'] }]}>
            {streakDays}d
          </Text>
          <Text style={[typography.caption, { color: theme.playSoftText, textAlign: 'center' }]}>
            Play Days
          </Text>
        </View>
      </View>

      <Text style={[typography.caption, { color: theme.textMuted, textAlign: 'center' }]}>
        {hideName
          ? 'Learned through play on JignyaKids · 100% On-Device PII-Safe'
          : 'Learned through play on JignyaKids · Name shared by parent'}
      </Text>
    </ViewShot>
  );
}

const styles = StyleSheet.create({
  certificate: {
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    borderWidth: 4,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.sm + 2,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.full,
  },
  avatarWrap: {
    width: 96,
    height: 96,
    borderRadius: 48,
    overflow: 'hidden',
    borderWidth: 3,
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    width: '100%',
  },
  statPill: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: 4,
    borderRadius: radius.md,
    borderWidth: 1.5,
  },
});
