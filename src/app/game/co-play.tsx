import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/app-icon';
import { BuddyHintBubble } from '@/components/buddy-hint-bubble';
import { ClayButton } from '@/components/clay-button';
import { STITCH_IMAGES } from '@/constants/stitch-images';
import { recordCompletedSkill } from '@/db/sqlite';
import { getShuffledCoPlayRounds } from '@/engine/puzzleGenerator';
import { speakPrompt, stopSpeech } from '@/services/audio';
import { EPHEMERAL_CHILD_ID, useAppStore } from '@/store/useAppStore';
import {
  clay,
  getDyslexiaTextStyle,
  getThemePalette,
  radius,
  spacing,
  typography,
} from '@/theme/tokens';

const ANIMALS = [
  { id: 'bear', label: 'Bear', img: STITCH_IMAGES.animalBear },
  { id: 'frog', label: 'Frog', img: STITCH_IMAGES.animalFrog },
  { id: 'duck', label: 'Duck', img: STITCH_IMAGES.animalDuck },
] as const;

/**
 * Bedtime Co-Play bonding screen:
 * - Shuffled rounds, transition tap-lock, cleaned-up timeouts & stopSpeech().
 * - Gentle elapsed Co-Play timer (automatically hidden when Zero Timers is ON).
 * - Respects global soundEnabled & gentleVoicePacing; persists mastery to SQLite.
 */
export default function BedtimeCoPlayScreen() {
  const insets = useSafeAreaInsets();
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const dyslexiaSpacing = useAppStore((s) => s.dyslexiaSpacing);
  const zeroTimers = useAppStore((s) => s.zeroTimers);
  const soundEnabled = useAppStore((s) => s.soundEnabled);
  const gentleVoicePacing = useAppStore((s) => s.gentleVoicePacing);
  const nickname = useAppStore((s) => s.activeChildNickname);
  const activeChildId = useAppStore((s) => s.activeChildId);
  const saveLocalProgress = useAppStore((s) => s.consentFlags.saveLocalProgress);
  const recordVictory = useAppStore((s) => s.recordVictory);
  const theme = getThemePalette(calmFocusMode);

  const rounds = useMemo(() => getShuffledCoPlayRounds(), []);
  const [roundIdx, setRoundIdx] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [feedback, setFeedback] = useState<'idle' | 'wrong' | 'right'>('idle');
  const [elapsedSec, setElapsedSec] = useState(0);

  const lockedRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const round = rounds[roundIdx];

  useEffect(() => {
    if (zeroTimers) return;
    const interval = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(interval);
  }, [zeroTimers]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      void stopSpeech();
    };
  }, []);

  const persistCoPlay = async () => {
    if (
      !saveLocalProgress ||
      !activeChildId ||
      activeChildId === EPHEMERAL_CHILD_ID
    ) {
      return;
    }
    try {
      await recordCompletedSkill({
        childId: activeChildId,
        skillId: 'phonics-coplay-bonding',
        skillLabel: 'Co-Play Beginning Sounds',
        domain: 'phonics',
      });
    } catch {
      // Non-blocking save.
    }
  };

  const handleTapAnimal = (id: 'bear' | 'frog' | 'duck') => {
    if (lockedRef.current) return;
    if (id === round.target) {
      lockedRef.current = true;
      setFeedback('right');
      void speakPrompt(`High five! That is the ${id}!`, {
        soundEnabled,
        gentlePacing: gentleVoicePacing || calmFocusMode,
      });

      if (timerRef.current) clearTimeout(timerRef.current);
      if (roundIdx + 1 >= rounds.length) {
        timerRef.current = setTimeout(() => {
          void persistCoPlay().then(() => {
            recordVictory({
              starsEarned: 50,
              skills: ['Parent Co-Play Bonding', 'Beginning Sounds'],
              title: 'Co-Play Complete!',
              domain: 'phonics',
            });
            router.replace('/game/victory');
          });
        }, 650);
      } else {
        timerRef.current = setTimeout(() => {
          setRoundIdx((r) => r + 1);
          setShowHint(false);
          setFeedback('idle');
          lockedRef.current = false;
        }, 700);
      }
    } else {
      setFeedback('wrong');
      void speakPrompt('Good try together! Check the clue again.', {
        soundEnabled,
        gentlePacing: gentleVoicePacing || calmFocusMode,
      });
    }
  };

  const mins = Math.floor(elapsedSec / 60);
  const secs = String(elapsedSec % 60).padStart(2, '0');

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
      {/* Top Bar */}
      <View style={styles.topBar}>
        <ClayButton
          variant="surface"
          size="sm"
          accessibilityLabel="Close Co-Play"
          onPress={() => {
            if (timerRef.current) clearTimeout(timerRef.current);
            void stopSpeech();
            if (router.canGoBack()) router.back();
            else router.replace('/(tabs)/map');
          }}
          contentStyle={styles.iconCap}
          style={{ width: 56 }}
        >
          <AppIcon name="close" size={22} color={theme.text} />
        </ClayButton>

        <View style={{ alignItems: 'center' }}>
          <Text style={[typography.labelMd, { color: theme.text }]}>
            Round {roundIdx + 1} of {rounds.length}
          </Text>
          {!zeroTimers ? (
            <Text style={[typography.caption, { color: theme.textMuted, fontVariant: ['tabular-nums'] }]}>
              Cozy time: {mins}:{secs}
            </Text>
          ) : null}
        </View>

        <View style={[styles.noAdsPill, { backgroundColor: theme.successSoft }]}>
          <Text style={[typography.caption, { color: theme.successSoftText }]}>No Ads</Text>
        </View>
      </View>

      {/* Parent's Clue Card */}
      <View
        style={[
          styles.clueCard,
          {
            backgroundColor: theme.skySoft,
            borderColor: theme.sky,
            boxShadow: calmFocusMode ? undefined : clay.cardShadow,
          },
        ]}
      >
        <View style={styles.clueHead}>
          <View style={styles.parentTitle}>
            <AppIcon name="family" size={22} color={theme.skyTextOnLight} />
            <Text style={[typography.heading, { color: theme.skySoftText }]}>
              Parent&apos;s Clue
            </Text>
          </View>
          <ClayButton
            variant="surface"
            size="sm"
            icon="hint"
            label="Hint"
            onPress={() => setShowHint((h) => !h)}
          />
        </View>

        <View style={styles.clueBody}>
          <Image
            source={STITCH_IMAGES.jiggyHappy}
            style={[styles.clueFox, { borderColor: theme.surface }]}
            contentFit="cover"
          />
          <Text
            style={[
              typography.bodyLg,
              getDyslexiaTextStyle(dyslexiaSpacing, 26),
              { color: theme.skySoftText, flex: 1 },
            ]}
          >
            Read aloud to {nickname}: &ldquo;{round.clue}&rdquo;
          </Text>
        </View>

        {showHint ? (
          <View style={[styles.hintStrip, { backgroundColor: theme.surface }]}>
            <Text style={[typography.body, { color: theme.textMuted }]}>
              Hint: {round.hint}
            </Text>
          </View>
        ) : null}
      </View>

      {/* Kid's Stage */}
      <Text
        style={[
          typography.title,
          getDyslexiaTextStyle(dyslexiaSpacing, 32),
          { color: theme.text, textAlign: 'center' },
        ]}
      >
        Kid&apos;s Stage — Tap the Animal!
      </Text>

      {feedback !== 'idle' ? (
        <View
          style={[
            styles.feedbackPill,
            {
              backgroundColor:
                feedback === 'right' ? theme.successSoft : theme.primarySoft,
              borderColor: feedback === 'right' ? theme.success : theme.primaryLip,
            },
          ]}
        >
          <Text style={[typography.bodyBold, { color: theme.text }]}>
            {feedback === 'right'
              ? 'Yay! High five together!'
              : 'Almost! Read the clue together and tap again.'}
          </Text>
        </View>
      ) : null}

      <View style={styles.animalsRow}>
        {ANIMALS.map((animal) => (
          <Pressable
            key={animal.id}
            accessibilityRole="button"
            accessibilityLabel={animal.label}
            onPress={() => handleTapAnimal(animal.id)}
            style={[
              styles.animalCard,
              {
                backgroundColor: theme.surface,
                borderColor:
                  feedback === 'right' && animal.id === round.target
                    ? theme.success
                    : theme.borderSubtle,
                boxShadow: calmFocusMode ? undefined : clay.cardShadow,
              },
            ]}
          >
            <Image source={animal.img} style={styles.animalImg} contentFit="cover" />
            <Text style={[typography.heading, { color: theme.text }]}>
              {animal.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Cheering Jiggy side-badge (Stitch 15 Co-Play polish) */}
      <BuddyHintBubble
        buddyId="jiggy"
        message={
          feedback === 'right'
            ? 'Woohoo! Great teamwork together!'
            : `Listen to the clue and tap together, ${nickname}!`
        }
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.lg,
    gap: spacing.lg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  iconCap: {
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  noAdsPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  clueCard: {
    borderRadius: radius.xl,
    borderWidth: 2,
    padding: spacing.lg,
    gap: spacing.md,
  },
  clueHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  parentTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  clueBody: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  clueFox: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 3,
  },
  hintStrip: {
    borderRadius: radius.md,
    padding: spacing.sm + 2,
  },
  feedbackPill: {
    borderRadius: radius.full,
    borderWidth: 2,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
  },
  animalsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  animalCard: {
    flex: 1,
    borderRadius: radius.xl,
    borderWidth: 2.5,
    borderBottomWidth: 6,
    padding: spacing.sm,
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  animalImg: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: radius.lg,
  },
});
