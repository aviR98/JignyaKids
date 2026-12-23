import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/app-icon';
import { BuddyHintBubble } from '@/components/buddy-hint-bubble';
import { ClayButton } from '@/components/clay-button';
import { GentleCelebrationOverlay } from '@/components/gentle-celebration-overlay';
import { SpeakerButton } from '@/components/speaker-button';
import { getBuddySpec } from '@/constants/buddies';
import { STITCH_IMAGES } from '@/constants/stitch-images';
import { recordCompletedSkill } from '@/db/sqlite';
import { VISUAL_LOGIC_PUZZLES } from '@/engine/puzzleGenerator';
import { speakPrompt, stopSpeech } from '@/services/audio';
import { EPHEMERAL_CHILD_ID, useAppStore } from '@/store/useAppStore';
import {
  clay,
  getDyslexiaTextStyle,
  getThemePalette,
  radius,
  spacing,
  touchTarget,
  typography,
} from '@/theme/tokens';

/**
 * Flow 6 (Stitch 20): Picture & Visual Logic Puzzle.
 * - Odd One Out (2x2 claymorphic buddy grid)
 * - Pattern Strip (4-slot sequence + glowing dashed '?')
 */
export default function VisualLogicScreen() {
  const insets = useSafeAreaInsets();
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const dyslexiaSpacing = useAppStore((s) => s.dyslexiaSpacing);
  const soundEnabled = useAppStore((s) => s.soundEnabled);
  const gentleVoicePacing = useAppStore((s) => s.gentleVoicePacing);
  const activeChildId = useAppStore((s) => s.activeChildId);
  const saveLocalProgress = useAppStore((s) => s.consentFlags.saveLocalProgress);
  const recordVictory = useAppStore((s) => s.recordVictory);
  const theme = getThemePalette(calmFocusMode);

  const [mode, setMode] = useState<'odd-one-out' | 'pattern'>('odd-one-out');
  const [idx, setIdx] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'tryAgain' | 'correct'>('idle');
  const [showCelebration, setShowCelebration] = useState(false);

  const pool = VISUAL_LOGIC_PUZZLES.filter((p) => p.kind === mode);
  const puzzle = pool[idx % pool.length];

  useEffect(() => {
    return () => {
      void stopSpeech();
    };
  }, []);

  const switchMode = (next: 'odd-one-out' | 'pattern') => {
    setMode(next);
    setIdx(0);
    setFeedback('idle');
  };

  const handlePick = async (buddyId: string) => {
    if (feedback === 'correct') return;
    if (buddyId === puzzle.correctAnswer) {
      setFeedback('correct');
      void speakPrompt('Wonderful spotting! You solved the logic puzzle!', {
        soundEnabled,
        gentlePacing: gentleVoicePacing || calmFocusMode,
      });
      if (saveLocalProgress && activeChildId && activeChildId !== EPHEMERAL_CHILD_ID) {
        try {
          await recordCompletedSkill({
            childId: activeChildId,
            skillId: puzzle.skillId,
            skillLabel: mode === 'odd-one-out' ? 'Odd One Out' : 'Pattern Logic',
            domain: 'visual-logic',
          });
        } catch {
          // Non-blocking save.
        }
      }
      recordVictory({
        starsEarned: 25,
        skills: [mode === 'odd-one-out' ? 'Visual Discrimination' : 'Pattern Sequences'],
        title: 'Logic Star!',
        domain: 'logic',
      });
      setShowCelebration(true);
    } else {
      setFeedback('tryAgain');
      void speakPrompt('Almost! Look closely at each buddy.', {
        soundEnabled,
        gentlePacing: gentleVoicePacing || calmFocusMode,
      });
    }
  };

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
      <View style={styles.headerRow}>
        <ClayButton
          variant="surface"
          size="sm"
          accessibilityLabel="Back to Play Map"
          onPress={() => {
            void stopSpeech();
            if (router.canGoBack()) router.back();
            else router.replace('/(tabs)/map');
          }}
          contentStyle={styles.iconCap}
          style={{ width: touchTarget.min }}
        >
          <AppIcon name="back" size={24} color={theme.text} />
        </ClayButton>

        <View
          style={[
            styles.modeToggle,
            { backgroundColor: theme.surface, borderColor: theme.borderSubtle },
          ]}
        >
          {([
            { id: 'odd-one-out', label: 'Odd One' },
            { id: 'pattern', label: 'Pattern' },
          ] as const).map((entry) => {
            const active = mode === entry.id;
            return (
              <Pressable
                key={entry.id}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => switchMode(entry.id)}
                style={[
                  styles.modeBtn,
                  active && { backgroundColor: theme.primary, borderColor: theme.primaryLip, borderWidth: 1.5 },
                ]}
              >
                <Text style={[typography.labelMd, { color: active ? theme.primaryText : theme.textMuted }]}>
                  {entry.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <SpeakerButton compact text={puzzle.prompt} />
      </View>

      {/* Prompt Card */}
      <View
        style={[
          styles.promptCard,
          {
            backgroundColor: theme.surface,
            borderColor: theme.borderSubtle,
            boxShadow: calmFocusMode ? undefined : clay.cardShadow,
          },
        ]}
      >
        <Text
          style={[
            typography.title,
            getDyslexiaTextStyle(dyslexiaSpacing, 32),
            { color: theme.text, textAlign: 'center' },
          ]}
        >
          {puzzle.prompt}
        </Text>
        <Text style={[typography.caption, { color: theme.textMuted }]}>
          Puzzle {idx + 1} of {pool.length}
        </Text>
      </View>

      {mode === 'odd-one-out' ? (
        /* 2×2 Claymorphic Buddy Grid */
        <View style={styles.grid}>
          {puzzle.choices.map((buddyId, i) => {
            const buddy = getBuddySpec(buddyId);
            const isWin = feedback === 'correct' && buddyId === puzzle.correctAnswer;
            return (
              <Pressable
                key={`${puzzle.id}-${i}`}
                accessibilityRole="button"
                accessibilityLabel={buddy.name}
                onPress={() => void handlePick(buddyId)}
                style={({ pressed }) => [
                  styles.oddTile,
                  {
                    backgroundColor: isWin ? theme.successSoft : buddy.accentBg(theme),
                    borderColor: isWin ? theme.success : buddy.accentLip(theme),
                    borderBottomWidth: pressed ? 2 : clay.lipDepth,
                    transform: [{ translateY: pressed ? 3 : 0 }],
                    boxShadow: calmFocusMode ? undefined : clay.cardShadow,
                  },
                ]}
              >
                <Image
                  source={STITCH_IMAGES[buddy.stickerKey]}
                  style={styles.oddImg}
                  contentFit="cover"
                />
                <Text style={[typography.heading, { color: theme.text }]}>
                  {buddy.name}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : (
        /* 4-Slot Horizontal Pattern Strip + Choices */
        <View style={{ gap: spacing.lg }}>
          <View
            style={[
              styles.stripCard,
              {
                backgroundColor: theme.canvasSky,
                borderColor: theme.sky,
                boxShadow: calmFocusMode ? undefined : clay.cardShadow,
              },
            ]}
          >
            {puzzle.items.map((buddyId, i) => {
              const buddy = getBuddySpec(buddyId);
              return (
                <View
                  key={`seq-${i}`}
                  style={[
                    styles.seqSlot,
                    { backgroundColor: buddy.accentBg(theme), borderColor: buddy.accentLip(theme) },
                  ]}
                >
                  <Image
                    source={STITCH_IMAGES[buddy.stickerKey]}
                    style={styles.seqImg}
                    contentFit="cover"
                  />
                </View>
              );
            })}
            <View
              style={[
                styles.seqSlot,
                {
                  backgroundColor: feedback === 'correct' ? theme.success : theme.primarySoft,
                  borderColor: feedback === 'correct' ? theme.successLip : theme.primaryLip,
                  borderStyle: feedback === 'correct' ? 'solid' : 'dashed',
                },
              ]}
            >
              {feedback === 'correct' ? (
                <Image
                  source={STITCH_IMAGES[getBuddySpec(puzzle.correctAnswer).stickerKey]}
                  style={styles.seqImg}
                  contentFit="cover"
                />
              ) : (
                <Text style={[typography.display, { color: theme.primaryTextOnLight }]}>?</Text>
              )}
            </View>
          </View>

          <View style={styles.choicesRow}>
            {puzzle.choices.map((buddyId, i) => {
              const buddy = getBuddySpec(buddyId);
              const isWin = feedback === 'correct' && buddyId === puzzle.correctAnswer;
              return (
                <Pressable
                  key={`ch-${i}`}
                  accessibilityRole="button"
                  accessibilityLabel={`Choose ${buddy.name}`}
                  onPress={() => void handlePick(buddyId)}
                  style={[
                    styles.choiceCard,
                    {
                      backgroundColor: isWin ? theme.successSoft : theme.surface,
                      borderColor: isWin ? theme.success : theme.borderSubtle,
                      boxShadow: calmFocusMode ? undefined : clay.buttonShadow,
                    },
                  ]}
                >
                  <Image
                    source={STITCH_IMAGES[buddy.stickerKey]}
                    style={styles.choiceImg}
                    contentFit="cover"
                  />
                  <Text style={[typography.labelMd, { color: theme.text }]}>{buddy.name}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      <BuddyHintBubble
        buddyId="rexy"
        message={
          feedback === 'tryAgain'
            ? puzzle.hint
            : mode === 'odd-one-out'
              ? 'One friend looks different! Tap them!'
              : 'Say each buddy name out loud to spot the repeat!'
        }
      />

      <GentleCelebrationOverlay
        visible={showCelebration}
        buddyId="rexy"
        title="Sharp Eyes!"
        message="Rexy cheered — you solved the visual logic puzzle!"
        starsEarned={25}
        wonderStars={3}
        ctaLabel="Next Puzzle"
        onContinue={() => {
          setShowCelebration(false);
          setFeedback('idle');
          setIdx((prev) => (prev + 1) % pool.length);
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  iconCap: {
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  modeToggle: {
    flexDirection: 'row',
    borderRadius: radius.full,
    borderWidth: 2,
    padding: 3,
    gap: 4,
  },
  modeBtn: {
    minHeight: touchTarget.min,
    paddingHorizontal: 14,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  promptCard: {
    borderRadius: radius.xl,
    borderWidth: 2,
    borderBottomWidth: 5,
    padding: spacing.md,
    alignItems: 'center',
    gap: 4,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  oddTile: {
    width: '47%',
    flexGrow: 1,
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    borderWidth: 2.5,
    padding: spacing.md,
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  oddImg: {
    width: 104,
    height: 104,
    borderRadius: radius.lg,
  },
  stripCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    padding: spacing.md,
    borderRadius: radius.xl,
    borderWidth: 2.5,
  },
  seqSlot: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: radius.lg,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  seqImg: {
    width: '100%',
    height: '100%',
  },
  choicesRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  choiceCard: {
    flex: 1,
    minHeight: 112,
    borderRadius: radius.xl,
    borderWidth: 2,
    borderBottomWidth: 5,
    padding: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  choiceImg: {
    width: 68,
    height: 68,
    borderRadius: radius.md,
  },
});
