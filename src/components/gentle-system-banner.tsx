import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppIcon } from '@/components/app-icon';
import { LANGUAGE_META, type SupportedLanguage } from '@/services/audio';
import { useAppStore } from '@/store/useAppStore';
import { getThemePalette, radius, spacing, touchTarget, typography } from '@/theme/tokens';

/**
 * Stitch 26: Honest Offline Mode Banner (zero fake "syncs later" cloud promises).
 */
export function OfflineModeBanner({ compact = false }: { compact?: boolean }) {
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const theme = getThemePalette(calmFocusMode);

  return (
    <View
      accessible
      accessibilityRole="text"
      style={[
        styles.banner,
        {
          backgroundColor: theme.successSoft,
          borderColor: theme.success,
          paddingVertical: compact ? spacing.xs + 2 : spacing.sm + 2,
        },
      ]}
    >
      <View style={[styles.iconCircle, { backgroundColor: theme.surface }]}>
        <AppIcon name="shield" size={18} color={theme.successTextOnLight} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[typography.labelMd, { color: theme.successSoftText }]}>
          Playing Offline — Saved on this device
        </Text>
        {!compact ? (
          <Text style={[typography.caption, { color: theme.successSoftText }]}>
            No Wi-Fi needed. Your Wonder Trail stays strictly on this device.
          </Text>
        ) : null}
      </View>
    </View>
  );
}

/**
 * Gentle parent-friendly notice when a regional offline TTS voice pack
 * (e.g., Kannada kn-IN or Hindi hi-IN) is missing on-device.
 */
export function MissingVoiceNotice({
  lang,
  onPressHelp,
}: {
  lang: SupportedLanguage;
  onPressHelp?: () => void;
}) {
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const theme = getThemePalette(calmFocusMode);
  const meta = LANGUAGE_META[lang];

  return (
    <View
      style={[
        styles.banner,
        {
          backgroundColor: theme.skySoft,
          borderColor: theme.sky,
        },
      ]}
    >
      <View style={[styles.iconCircle, { backgroundColor: theme.surface }]}>
        <AppIcon name="speaker" size={18} color={theme.skyTextOnLight} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[typography.labelMd, { color: theme.skySoftText }]}>
          {meta.label} offline voice not installed
        </Text>
        <Text style={[typography.caption, { color: theme.skySoftText }]}>
          Visual prompts keep working! Grown-ups can install {meta.label} voice in device Text-to-Speech settings.
        </Text>
        {onPressHelp ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Check offline voices`}
            onPress={onPressHelp}
            style={styles.helpBtn}
          >
            <Text style={[typography.labelMd, { color: theme.skyTextOnLight }]}>
              Open Voice Check →
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    borderRadius: radius.lg,
    borderWidth: 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  helpBtn: {
    minHeight: touchTarget.min,
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
});
