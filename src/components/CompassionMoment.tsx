import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  getCharacterConfig,
  type CharacterId,
  type CompassionOption,
} from '@/characters/characterConfig';
import { AppIcon } from '@/components/app-icon';
import { ClayButton } from '@/components/clay-button';
import { SpeakerButton } from '@/components/speaker-button';
import { speakPrompt } from '@/services/audio';
import { useAppStore } from '@/store/useAppStore';
import {
  getDyslexiaTextStyle,
  getThemePalette,
  radius,
  spacing,
  typography,
} from '@/theme/tokens';

export interface CompassionMomentProps {
  characterId: CharacterId;
  questIndex?: number;
  onComplete?: () => void;
}

/**
 * Kindness Quest shown every 3rd completed lesson.
 * Zero-shame design: BOTH picture choices are celebrated as thoughtful and kind—
 * there are never red wrong states, only warm learning explanations.
 */
export function CompassionMoment({
  characterId,
  questIndex = 0,
  onComplete,
}: CompassionMomentProps) {
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const soundEnabled = useAppStore((s) => s.soundEnabled);
  const dyslexiaSpacing = useAppStore((s) => s.dyslexiaSpacing);
  const recordCompassionQuest = useAppStore((s) => s.recordCompassionQuest);
  const theme = getThemePalette(calmFocusMode);
  const config = getCharacterConfig(characterId);

  const lessons = config.pedagogy.compassionLessons;
  const quest = lessons[questIndex % lessons.length];
  const [chosen, setChosen] = useState<CompassionOption | null>(null);

  const handleChoose = (option: CompassionOption) => {
    if (!calmFocusMode) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }
    setChosen(option);
    recordCompassionQuest(quest.id, characterId);
    // Gentle slow cadence (Barnaby/Ollie feel) for compassion reflection.
    void speakPrompt(`${option.praise} ${option.explanation}`, {
      language: 'en',
      soundEnabled,
      rate: 0.84,
      pitch: 1.0,
    });
  };

  return (
    <View
      testID={`compassion-moment-${characterId}`}
      style={[
        styles.card,
        { backgroundColor: theme.magicSoft, borderColor: theme.magic },
      ]}
    >
      <View style={styles.headerRow}>
        <View
          style={[
            styles.badge,
            { backgroundColor: theme.surface, borderColor: theme.magic },
          ]}
        >
          <AppIcon name="heart" size={18} color={theme.playTextOnLight} />
          <Text style={[typography.caption, { color: theme.magicSoftText }]}>
            Kindness Quest
          </Text>
        </View>
        <SpeakerButton
          compact
          text={chosen ? `${chosen.praise} ${chosen.explanation}` : quest.prompt}
        />
      </View>

      <Text
        style={[
          typography.bodyLg,
          getDyslexiaTextStyle(dyslexiaSpacing, 26),
          { color: theme.magicSoftText },
        ]}
      >
        {quest.prompt}
      </Text>

      {chosen === null ? (
        <View style={styles.optionsCol}>
          {[quest.optionA, quest.optionB].map((opt, idx) => (
            <Pressable
              key={opt.label}
              testID={`compassion-option-${idx}`}
              accessibilityRole="button"
              accessibilityLabel={opt.label}
              onPress={() => handleChoose(opt)}
              style={({ pressed }) => [
                styles.optionBtn,
                {
                  backgroundColor: pressed ? theme.successSoft : theme.surface,
                  borderColor: idx === 0 ? theme.success : theme.sky,
                },
              ]}
            >
              <View
                style={[
                  styles.optionIcon,
                  {
                    backgroundColor: idx === 0 ? theme.successSoft : theme.skySoft,
                  },
                ]}
              >
                <AppIcon
                  name={opt.icon}
                  size={28}
                  color={idx === 0 ? theme.successTextOnLight : theme.skyTextOnLight}
                />
              </View>
              <Text
                style={[
                  typography.bodyBold,
                  getDyslexiaTextStyle(dyslexiaSpacing, 22),
                  { color: theme.text, flex: 1 },
                ]}
              >
                {opt.label}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : (
        <View
          style={[
            styles.feedbackBox,
            { backgroundColor: theme.successSoft, borderColor: theme.success },
          ]}
        >
          <View style={styles.feedbackHead}>
            <AppIcon name="sparkle" size={20} color={theme.successTextOnLight} />
            <Text style={[typography.heading, { color: theme.successSoftText }]}>
              {chosen.praise} +5 ★
            </Text>
          </View>
          <Text
            style={[
              typography.body,
              getDyslexiaTextStyle(dyslexiaSpacing, 22),
              { color: theme.successSoftText },
            ]}
          >
            {chosen.explanation}
          </Text>
          {onComplete ? (
            <ClayButton
              variant="success"
              size="sm"
              label="Yay! Continue"
              fullWidth
              onPress={onComplete}
            />
          ) : null}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    borderRadius: radius.xl,
    borderWidth: 2.5,
    padding: spacing.lg,
    gap: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.full,
    borderWidth: 1.5,
  },
  optionsCol: {
    gap: spacing.sm + 2,
  },
  optionBtn: {
    minHeight: 88,
    borderRadius: radius.lg,
    borderWidth: 2.5,
    borderBottomWidth: 5,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  optionIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  feedbackBox: {
    borderRadius: radius.lg,
    borderWidth: 2,
    padding: spacing.md,
    gap: spacing.sm,
  },
  feedbackHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
});
