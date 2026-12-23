import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getCharacterConfig } from '@/characters/characterConfig';
import { AppIcon } from '@/components/app-icon';
import { BuddyLottieFallback } from '@/components/BuddyLottieFallback';
import { ClayButton } from '@/components/clay-button';
import { CompassionMoment } from '@/components/CompassionMoment';
import { ConfettiBurst } from '@/components/confetti-burst';
import { SpeakerButton } from '@/components/speaker-button';
import { stopSpeech } from '@/services/audio';
import { selectActiveProgress, useAppStore } from '@/store/useAppStore';
import {
  clay,
  getDyslexiaTextStyle,
  getThemePalette,
  radius,
  spacing,
  typography,
} from '@/theme/tokens';

/**
 * Celebratory Victory screen:
 * - Honest empty state if deep-linked directly without completing a round (no fake +60 Stars).
 * - Reanimated ConfettiBurst (respects Calm Focus & Reduce Motion).
 */
export default function VictoryCelebrationScreen() {
  const insets = useSafeAreaInsets();
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const dyslexiaSpacing = useAppStore((s) => s.dyslexiaSpacing);
  const nickname = useAppStore((s) => s.activeChildNickname);
  const lastVictory = useAppStore((s) => s.lastVictory);
  const clearLastVictory = useAppStore((s) => s.clearLastVictory);
  const progress = useAppStore(selectActiveProgress);
  const theme = getThemePalette(calmFocusMode);

  useEffect(() => {
    return () => {
      void stopSpeech();
    };
  }, []);

  const hasResult = lastVictory !== null;
  const victoryBuddyId = lastVictory?.buddyId ?? progress.selectedWardrobeBuddy ?? 'jiggy';
  const victoryConfig = getCharacterConfig(victoryBuddyId);
  const [compassionDone, setCompassionDone] = useState(false);
  const showCompassion = Boolean(lastVictory?.triggerCompassion && !compassionDone);
  const animalFact =
    victoryConfig.pedagogy.animalFacts[
      (progress.lessonsCompletedCount ?? 0) % victoryConfig.pedagogy.animalFacts.length
    ];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.canvasWarm }}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + spacing.xl,
          paddingBottom: insets.bottom + spacing.xl,
        },
      ]}
    >
      <View style={styles.heroCenter}>
        <ConfettiBurst active={hasResult} />
        <View style={styles.starsRow}>
          <AppIcon name="star" size={40} color={theme.primaryLip} />
          <AppIcon name="star" size={56} color={theme.primary} />
          <AppIcon name="star" size={40} color={theme.primaryLip} />
        </View>
        <BuddyLottieFallback
          characterId={victoryBuddyId}
          animation={hasResult ? 'victory' : 'idle'}
          size={184}
        />
      </View>

      <Text
        style={[
          typography.display,
          getDyslexiaTextStyle(dyslexiaSpacing, 38),
          { color: theme.text, textAlign: 'center' },
        ]}
      >
        {hasResult ? `Amazing Job, ${nickname}!` : `Ready to Play, ${nickname}?`}
      </Text>

      {hasResult ? (
        <>
          <View
            style={[
              styles.rewardPill,
              { backgroundColor: theme.primarySoft, borderColor: theme.primaryLip },
            ]}
          >
            <AppIcon name="star" size={22} color={theme.primaryTextOnLight} />
            <Text style={[typography.heading, { color: theme.primaryText }]}>
              +{lastVictory.starsEarned} Stars Earned!
            </Text>
          </View>

          <View
            style={[
              styles.card,
              {
                backgroundColor: theme.surface,
                borderColor: theme.borderSubtle,
                boxShadow: calmFocusMode ? undefined : clay.cardShadow,
              },
            ]}
          >
            <View style={styles.levelHead}>
              <Text style={[typography.heading, { color: theme.text }]}>
                Level {progress.level}
              </Text>
              <Text style={[typography.labelMd, { color: theme.magic, fontVariant: ['tabular-nums'] }]}>
                {progress.xp}%
              </Text>
            </View>
            <View style={[styles.track, { backgroundColor: theme.surfaceMuted }]}>
              <View
                style={[
                  styles.fill,
                  { width: `${Math.max(8, progress.xp)}%`, backgroundColor: theme.magic },
                ]}
              />
            </View>
          </View>

          {lastVictory.skills.length > 0 ? (
            <View
              style={[
                styles.card,
                { backgroundColor: theme.successSoft, borderColor: theme.success },
              ]}
            >
              <Text style={[typography.heading, { color: theme.successSoftText }]}>
                Skills Practiced
              </Text>
              <View style={{ gap: spacing.sm }}>
                {lastVictory.skills.map((skill) => (
                  <View key={skill} style={styles.skillRow}>
                    <AppIcon name="check" size={22} color={theme.successTextOnLight} />
                    <Text
                      style={[
                        typography.bodyLg,
                        getDyslexiaTextStyle(dyslexiaSpacing, 26),
                        { color: theme.successSoftText },
                      ]}
                    >
                      {skill}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}
        </>
      ) : (
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.borderSubtle },
          ]}
        >
          <Text style={[typography.body, { color: theme.textMuted, textAlign: 'center' }]}>
            Complete a game, story, or tracing round on the Play Map to earn stars and celebrate here!
          </Text>
        </View>
      )}

      {hasResult ? (
        <View
          style={[
            styles.card,
            { backgroundColor: theme.skySoft, borderColor: theme.sky },
          ]}
        >
          <View style={styles.levelHead}>
            <Text style={[typography.heading, { color: theme.skySoftText }]}>
              Real {victoryConfig.species} Fact
            </Text>
            <SpeakerButton compact text={animalFact} />
          </View>
          <Text
            style={[
              typography.body,
              getDyslexiaTextStyle(dyslexiaSpacing, 22),
              { color: theme.skySoftText },
            ]}
          >
            {animalFact}
          </Text>
        </View>
      ) : null}

      {showCompassion ? (
        <CompassionMoment
          characterId={victoryBuddyId}
          questIndex={Math.floor((progress.lessonsCompletedCount ?? 0) / 3)}
          onComplete={() => setCompassionDone(true)}
        />
      ) : null}

      <ClayButton
        variant="sky"
        size="lg"
        icon="pets"
        label={`Visit ${victoryConfig.name} in 3D`}
        fullWidth
        onPress={() => {
          clearLastVictory();
          router.push({
            pathname: '/(tabs)/pet-room',
            params: { character: victoryBuddyId },
          });
        }}
      />

      <ClayButton
        variant="success"
        size="lg"
        icon="arrowRight"
        iconPosition="right"
        label={hasResult ? 'Next Adventure' : 'Go to Play Map'}
        fullWidth
        onPress={() => {
          clearLastVictory();
          router.replace('/(tabs)/map');
        }}
      />

      <ClayButton
        variant="surface"
        icon="trophy"
        label="Check Daily Quests"
        fullWidth
        onPress={() => {
          clearLastVictory();
          router.replace('/(tabs)/quests');
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    gap: spacing.md,
  },
  heroCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    gap: spacing.sm,
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
  },
  rewardPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.full,
    borderWidth: 2.5,
  },
  card: {
    width: '100%',
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    borderWidth: 2,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  levelHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  track: {
    height: 16,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radius.full,
  },
  skillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
});
