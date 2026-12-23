import { StyleSheet, Text, View } from 'react-native';

import { AppIcon } from '@/components/app-icon';
import { ClayButton } from '@/components/clay-button';
import { speakPrompt } from '@/services/audio';
import { selectActiveProgress, useAppStore } from '@/store/useAppStore';
import { getThemePalette, radius, spacing, touchTarget, typography } from '@/theme/tokens';

export type SpeakerButtonProps = {
  text: string;
  label?: string;
  compact?: boolean;
  accessibilityLabel?: string;
  testID?: string;
};

export function SpeakerButton({
  text,
  label,
  compact = false,
  accessibilityLabel,
  testID,
}: SpeakerButtonProps) {
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const progress = useAppStore(selectActiveProgress);
  const soundEnabled = useAppStore((s) => s.soundEnabled);
  const setSoundEnabled = useAppStore((s) => s.setSoundEnabled);
  const gentleVoicePacing = useAppStore((s) => s.gentleVoicePacing);
  const theme = getThemePalette(calmFocusMode);

  const handleSpeak = () => {
    if (!soundEnabled) {
      // Visually honest: tapping muted speaker turns sound back ON before speaking.
      setSoundEnabled(true);
    }
    void speakPrompt(text, {
      language: progress.bilingualLang,
      soundEnabled: true,
      gentlePacing: gentleVoicePacing || calmFocusMode,
    });
  };

  return (
    <ClayButton
      testID={testID}
      variant={soundEnabled ? 'sky' : 'surface'}
      accessibilityLabel={
        accessibilityLabel ??
        (soundEnabled ? 'Listen to instructions' : 'Unmute and listen to instructions')
      }
      onPress={handleSpeak}
      contentStyle={[
        compact ? styles.compactCap : styles.cap,
        { borderRadius: compact ? radius.full : radius.lg },
      ]}
      style={compact ? styles.compactWrapper : undefined}
    >
      <View style={styles.row}>
        <AppIcon
          name={soundEnabled ? 'speaker' : 'mute'}
          size={compact ? 24 : 20}
          color={soundEnabled ? theme.skyText : theme.text}
        />
        {!compact && label ? (
          <Text
            maxFontSizeMultiplier={1.2}
            style={[
              typography.labelMd,
              { color: soundEnabled ? theme.skyText : theme.text },
            ]}
          >
            {soundEnabled ? label : 'Tap to Unmute'}
          </Text>
        ) : null}
      </View>
    </ClayButton>
  );
}

const styles = StyleSheet.create({
  compactWrapper: {
    width: touchTarget.min,
  },
  compactCap: {
    paddingHorizontal: 0,
    paddingVertical: 0,
    width: touchTarget.min,
    minHeight: touchTarget.min,
  },
  cap: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    minHeight: touchTarget.min,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
});
