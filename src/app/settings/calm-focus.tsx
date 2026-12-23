import { Host, Switch } from '@expo/ui';
import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/app-icon';
import { ClayButton } from '@/components/clay-button';
import { useAppStore } from '@/store/useAppStore';
import { calmPalette, getDyslexiaTextStyle, getThemePalette, palette, radius, spacing, typography } from '@/theme/tokens';

/**
 * Neurodiverse-Friendly Sensory & Focus Controls.
 * Wires Calm Focus Mode, Zero Timers (hides Co-Play gentle timer),
 * Dyslexia Spacing (prompts, buttons, headings, storybook words),
 * Sound Mute toggle, and Gentle Voice Pacing.
 */
export default function CalmFocusModeScreen() {
  const insets = useSafeAreaInsets();
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const zeroTimers = useAppStore((s) => s.zeroTimers);
  const dyslexiaSpacing = useAppStore((s) => s.dyslexiaSpacing);
  const gentleVoicePacing = useAppStore((s) => s.gentleVoicePacing);
  const soundEnabled = useAppStore((s) => s.soundEnabled);
  const setCalmFocusMode = useAppStore((s) => s.setCalmFocusMode);
  const setZeroTimers = useAppStore((s) => s.setZeroTimers);
  const setDyslexiaSpacing = useAppStore((s) => s.setDyslexiaSpacing);
  const setGentleVoicePacing = useAppStore((s) => s.setGentleVoicePacing);
  const setSoundEnabled = useAppStore((s) => s.setSoundEnabled);
  const theme = getThemePalette(calmFocusMode);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.canvasWarm }}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + spacing.md,
          paddingBottom: insets.bottom + spacing.xl,
        },
      ]}
    >
      <View style={styles.header}>
        <ClayButton
          variant="surface"
          size="sm"
          accessibilityLabel="Back"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/map'))}
          contentStyle={styles.iconCap}
          style={{ width: 56 }}
        >
          <AppIcon name="back" size={24} color={theme.text} />
        </ClayButton>
        <View style={{ flex: 1 }}>
          <Text
            style={[
              typography.title,
              getDyslexiaTextStyle(dyslexiaSpacing, 32),
              { color: theme.text },
            ]}
          >
            Sensory &amp; Focus Controls
          </Text>
          <Text style={[typography.caption, { color: theme.textMuted }]}>
            Neurodiverse-Friendly Settings
          </Text>
        </View>
      </View>

      {/* Side-by-Side Live Preview (explicitly shows Standard vs Calm swatches) */}
      <View style={styles.previewRow}>
        <View
          style={[
            styles.previewCard,
            {
              backgroundColor: palette.canvasWarm,
              borderColor: !calmFocusMode ? palette.primaryLip : palette.borderSubtle,
            },
          ]}
        >
          <Text style={[typography.caption, { color: palette.text }]}>Standard Toy-Box</Text>
          <View style={[styles.previewBadge, { backgroundColor: palette.primary }]}>
            <AppIcon name="bolt" size={18} color={palette.text} />
            <Text style={[typography.heading, { color: palette.text }]}>4 + 3</Text>
          </View>
          <Text style={[typography.caption, { color: palette.textMuted }]}>Bright &amp; Bouncy</Text>
        </View>

        <View
          style={[
            styles.previewCard,
            {
              backgroundColor: calmPalette.canvasWarm,
              borderColor: calmFocusMode ? calmPalette.successLip : calmPalette.borderSubtle,
            },
          ]}
        >
          <Text style={[typography.caption, { color: calmPalette.text }]}>
            Calm Focus {calmFocusMode ? '(Active)' : ''}
          </Text>
          <View style={[styles.previewBadge, { backgroundColor: calmPalette.successSoft }]}>
            <AppIcon name="calm" size={18} color={calmPalette.successTextOnLight} />
            <Text style={[typography.heading, { color: calmPalette.text, letterSpacing: 1.5 }]}>
              4 + 3
            </Text>
          </View>
          <Text style={[typography.caption, { color: calmPalette.textMuted }]}>Soft &amp; Unhurried</Text>
        </View>
      </View>

      <View
        style={[
          styles.badgePill,
          { backgroundColor: theme.successSoft, borderColor: theme.success },
        ]}
      >
        <AppIcon name="calm" size={16} color={theme.successTextOnLight} />
        <Text style={[typography.labelMd, { color: theme.successSoftText }]}>
          ADHD &amp; Dyslexia Friendly
        </Text>
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: theme.surface, borderColor: theme.borderSubtle },
        ]}
      >
        <ToggleRow
          title="Calm Focus Mode"
          subtitle="Muted palette · Gentler motion & zero confetti"
          value={calmFocusMode}
          onChange={setCalmFocusMode}
          textColor={theme.text}
          mutedColor={theme.textMuted}
          dyslexia={dyslexiaSpacing}
        />
        <ToggleRow
          title="Hide All Session Timers"
          subtitle="Removes Co-Play timer displays for unhurried play"
          value={zeroTimers}
          onChange={setZeroTimers}
          textColor={theme.text}
          mutedColor={theme.textMuted}
          dyslexia={dyslexiaSpacing}
        />
        <ToggleRow
          title="Dyslexia-Friendly Spacing"
          subtitle="Wider letter & line gaps across prompts, stories & buttons"
          value={dyslexiaSpacing}
          onChange={setDyslexiaSpacing}
          textColor={theme.text}
          mutedColor={theme.textMuted}
          dyslexia={dyslexiaSpacing}
        />
        <ToggleRow
          title="Gentle Voice Pacing"
          subtitle="0.80x calm reading speed for clear listening"
          value={gentleVoicePacing}
          onChange={setGentleVoicePacing}
          textColor={theme.text}
          mutedColor={theme.textMuted}
          dyslexia={dyslexiaSpacing}
        />
        <ToggleRow
          title="Voice & Sound Effects"
          subtitle="Turn off for quiet environments"
          value={soundEnabled}
          onChange={setSoundEnabled}
          textColor={theme.text}
          mutedColor={theme.textMuted}
          dyslexia={dyslexiaSpacing}
        />
      </View>

      <Text style={[typography.body, { color: theme.textMuted, textAlign: 'center' }]}>
        Designed for calm, focused, tantrum-free learning.
      </Text>
    </ScrollView>
  );
}

function ToggleRow({
  title,
  subtitle,
  value,
  onChange,
  textColor,
  mutedColor,
  dyslexia,
}: {
  title: string;
  subtitle: string;
  value: boolean;
  onChange: (next: boolean) => void;
  textColor: string;
  mutedColor: string;
  dyslexia: boolean;
}) {
  return (
    <View style={styles.toggleRow}>
      <View style={{ flex: 1 }}>
        <Text
          style={[
            typography.bodyBold,
            getDyslexiaTextStyle(dyslexia, 22),
            { color: textColor, fontSize: 16 },
          ]}
        >
          {title}
        </Text>
        <Text style={[typography.caption, { color: mutedColor }]}>{subtitle}</Text>
      </View>
      <Host matchContents seedColor={palette.success}>
        <Switch value={value} onValueChange={onChange} />
      </Host>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.lg,
    gap: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconCap: {
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  previewRow: {
    flexDirection: 'row',
    gap: spacing.sm + 2,
  },
  previewCard: {
    flex: 1,
    borderRadius: radius.xl,
    borderWidth: 3,
    padding: spacing.md,
    alignItems: 'center',
    gap: spacing.sm,
  },
  previewBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.md,
  },
  badgePill: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radius.full,
    borderWidth: 1.5,
  },
  card: {
    borderRadius: radius.xl,
    borderWidth: 2,
    padding: spacing.md,
    gap: spacing.md,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
});
