import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/app-icon';
import { ClayButton } from '@/components/clay-button';
import { ClaySheet } from '@/components/clay-sheet';
import { JiggyMascot } from '@/components/jiggy-mascot';
import { ShapeGlyph } from '@/components/shape-glyph';
import { SpeakerButton } from '@/components/speaker-button';
import { STITCH_IMAGES } from '@/constants/stitch-images';
import { getMasteryRecords, upsertLessonState, upsertMasteryRecord } from '@/db/sqlite';
import {
  FEEDBACK_PHRASES,
  generateSortMatchPuzzle,
  type SortMatchPuzzle,
} from '@/engine/puzzleGenerator';
import {
  computeNextSM2,
  createInitialMastery,
  gradeFromOutcome,
  selectDueSkills,
  type MasteryDomain,
} from '@/engine/srsEngine';
import { speakPrompt, stopSpeech } from '@/services/audio';
import {
  EPHEMERAL_CHILD_ID,
  selectActiveProgress,
  useAppStore,
} from '@/store/useAppStore';
import {
  clay,
  fonts,
  getDyslexiaTextStyle,
  getThemePalette,
  radius,
  spacing,
  typography,
} from '@/theme/tokens';

const TOTAL_ROUNDS = 5;

export default function ActiveRecallGameScreen() {
  const insets = useSafeAreaInsets();
  const { mode, step } = useLocalSearchParams<{ mode?: string; step?: string }>();
  const trailStep = step ? Number(step) : null;

  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const dyslexiaSpacing = useAppStore((s) => s.dyslexiaSpacing);
  const ageBand = useAppStore((s) => s.activeChildAgeBand);
  const activeChildId = useAppStore((s) => s.activeChildId);
  const saveLocalProgress = useAppStore((s) => s.consentFlags.saveLocalProgress);
  const soundEnabled = useAppStore((s) => s.soundEnabled);
  const gentleVoicePacing = useAppStore((s) => s.gentleVoicePacing);
  const recordVictory = useAppStore((s) => s.recordVictory);
  const completeTrailStep = useAppStore((s) => s.completeTrailStep);
  const progress = useAppStore(selectActiveProgress);
  const theme = getThemePalette(calmFocusMode);

  const [seq, setSeq] = useState(0);
  const [puzzle, setPuzzle] = useState<SortMatchPuzzle | null>(null);
  const [loading, setLoading] = useState(true);
  const [dbError, setDbError] = useState<string | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [streak, setStreak] = useState(0);
  const [hintOpen, setHintOpen] = useState(false);
  const [usedHint, setUsedHint] = useState(false);
  const [micNote, setMicNote] = useState(false);
  const [feedback, setFeedback] = useState<'idle' | 'tryAgain' | 'correct'>('idle');
  const [masteredSkills, setMasteredSkills] = useState<string[]>([]);

  const isSubmittingRef = useRef(false);
  const nextTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dueQueueRef = useRef<string[]>([]);

  // Cleanup speech & navigation timer on unmount.
  useEffect(() => {
    return () => {
      if (nextTimerRef.current) clearTimeout(nextTimerRef.current);
      void stopSpeech();
    };
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(seq === 0 && puzzle === null);
      setDbError(null);
      let preferredDomain: MasteryDomain | undefined;
      let targetSkillId: string | undefined;

      if (
        mode === 'colors' ||
        mode === 'shapes' ||
        mode === 'counting' ||
        mode === 'phonics'
      ) {
        preferredDomain = mode;
      } else if (mode === 'math') {
        preferredDomain = 'addition';
      } else if (
        (mode === 'review' || mode === 'boost') &&
        saveLocalProgress &&
        activeChildId &&
        activeChildId !== EPHEMERAL_CHILD_ID
      ) {
        try {
          if (seq === 0) {
            const records = await getMasteryRecords(activeChildId);
            dueQueueRef.current = selectDueSkills(records)
              .filter((r) => r.domain !== 'tracing')
              .map((r) => r.skillId);
          }
          targetSkillId = dueQueueRef.current[seq];
        } catch {
          if (active) setDbError('Playing offline practice — could not read saved review queue.');
        }
      }

      if (!active) return;
      const next = generateSortMatchPuzzle(ageBand, seq, preferredDomain, {
        targetSkillId,
        focus: progress.superpowerFocus,
      });
      setPuzzle(next);
      setLoading(false);
      setAttempts(0);
      setUsedHint(false);
      setFeedback('idle');
      setMicNote(false);
      isSubmittingRef.current = false;

      void speakPrompt(next.spokenPrompt[progress.bilingualLang] ?? next.spokenPrompt.en, {
        language: progress.bilingualLang,
        soundEnabled,
        gentlePacing: gentleVoicePacing || calmFocusMode,
      });
    })();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seq, ageBand, mode, activeChildId, saveLocalProgress]);

  const persistSM2 = async (current: SortMatchPuzzle, correct: boolean, attemptCount: number) => {
    if (
      !saveLocalProgress ||
      !activeChildId ||
      activeChildId === EPHEMERAL_CHILD_ID
    ) {
      return;
    }
    try {
      const all = await getMasteryRecords(activeChildId);
      const existing =
        all.find((r) => r.skillId === current.skillId) ??
        createInitialMastery(
          activeChildId,
          current.skillId,
          current.skillLabel,
          current.domain,
        );
      const quality = gradeFromOutcome({ correct, attempts: attemptCount, usedHint });
      await upsertMasteryRecord(computeNextSM2(existing, quality));
      await upsertLessonState({
        childId: activeChildId,
        lessonId: current.domain,
        status: correct ? 'completed' : 'in_progress',
        bestScore: correct ? 100 : 50,
        attempts: 1,
        updatedAt: Date.now(),
      });
    } catch {
      setDbError('Could not save this score locally, but you can keep playing!');
    }
  };

  const handleOptionPress = async (optionId: string) => {
    if (!puzzle || feedback === 'correct' || isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);

    const phrases = FEEDBACK_PHRASES[progress.bilingualLang] ?? FEEDBACK_PHRASES.en;

    try {
      if (optionId === puzzle.correctOptionId) {
        setFeedback('correct');
        setStreak((s) => s + 1);
        const nextSkills = masteredSkills.includes(puzzle.skillLabel)
          ? masteredSkills
          : [...masteredSkills, puzzle.skillLabel];
        setMasteredSkills(nextSkills);
        await persistSM2(puzzle, true, nextAttempts);
        void speakPrompt(phrases.correct, {
          language: progress.bilingualLang,
          soundEnabled,
          gentlePacing: gentleVoicePacing || calmFocusMode,
        });

        if (seq + 1 >= TOTAL_ROUNDS) {
          const starsEarned = mode === 'boost' ? 60 : 40;
          if (trailStep && Number.isFinite(trailStep) && trailStep >= 1) {
            completeTrailStep(trailStep);
          }
          recordVictory({
            starsEarned,
            skills: nextSkills,
            title:
              mode === 'boost'
                ? 'Memory Boost Complete!'
                : mode === 'phonics'
                  ? 'Phonics Complete!'
                  : 'Round Complete!',
            domain:
              mode === 'boost'
                ? 'boost'
                : mode === 'phonics'
                  ? 'phonics'
                  : 'math',
          });
          if (nextTimerRef.current) clearTimeout(nextTimerRef.current);
          nextTimerRef.current = setTimeout(() => router.replace('/game/victory'), 550);
        }
      } else {
        setFeedback('tryAgain');
        setStreak(0);
        await persistSM2(puzzle, false, nextAttempts);
        void speakPrompt(phrases.wrong, {
          language: progress.bilingualLang,
          soundEnabled,
          gentlePacing: gentleVoicePacing || calmFocusMode,
        });
      }
    } finally {
      isSubmittingRef.current = false;
    }
  };

  if (loading || !puzzle) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: theme.canvasWarm,
          alignItems: 'center',
          justifyContent: 'center',
          gap: spacing.sm,
        }}
      >
        <ActivityIndicator size="large" color={theme.sky} />
        <Text style={[typography.bodyBold, { color: theme.textMuted }]}>
          Getting your puzzle ready...
        </Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.canvasWarm }}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + spacing.md,
            paddingBottom: insets.bottom + spacing.xl,
          },
        ]}
      >
        <View style={styles.hudRow}>
          <ClayButton
            variant="surface"
            size="sm"
            accessibilityLabel="Back to Play Map"
            onPress={() => {
              if (nextTimerRef.current) clearTimeout(nextTimerRef.current);
              void stopSpeech();
              if (router.canGoBack()) router.back();
              else router.replace('/(tabs)/map');
            }}
            contentStyle={styles.iconCap}
            style={{ width: 50 }}
          >
            <AppIcon name="back" size={24} color={theme.text} />
          </ClayButton>

          <View
            style={[
              styles.streakBadge,
              { backgroundColor: theme.playSoft, borderColor: theme.play },
            ]}
          >
            <AppIcon name="flame" size={16} color={theme.playTextOnLight} />
            <Text style={[typography.labelMd, { color: theme.playSoftText }]}>
              {streak > 0 ? `${streak}x Streak!` : 'Ready!'}
            </Text>
          </View>

          <Text style={[typography.labelMd, { color: theme.textMuted, fontVariant: ['tabular-nums'] }]}>
            {Math.min(seq + 1, TOTAL_ROUNDS)} / {TOTAL_ROUNDS}
          </Text>
        </View>

        <View style={[styles.progressTrack, { backgroundColor: theme.surfaceMuted }]}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${Math.round(((seq + (feedback === 'correct' ? 1 : 0)) / TOTAL_ROUNDS) * 100)}%`,
                backgroundColor: theme.success,
              },
            ]}
          />
        </View>

        {dbError ? (
          <View style={[styles.infoBanner, { backgroundColor: theme.playSoft, borderColor: theme.playLip }]}>
            <Text style={[typography.caption, { color: theme.playTextOnLight, textAlign: 'center' }]}>
              {dbError}
            </Text>
          </View>
        ) : null}

        <View style={styles.toolsRow}>
          <SpeakerButton
            label="Hear Question"
            text={puzzle.spokenPrompt[progress.bilingualLang] ?? puzzle.spokenPrompt.en}
          />
          <ClayButton
            variant="magic"
            icon="hint"
            label="Hint"
            onPress={() => {
              setUsedHint(true);
              setHintOpen(true);
            }}
          />
          <ClayButton
            variant="surface"
            size="sm"
            accessibilityLabel="Microphone offline in V1"
            onPress={() => setMicNote((v) => !v)}
            contentStyle={styles.iconCap}
            style={{ width: 50 }}
          >
            <AppIcon name="micOff" size={20} color={theme.textMuted} />
          </ClayButton>
        </View>

        {micNote ? (
          <View
            style={[
              styles.infoBanner,
              { backgroundColor: theme.skySoft, borderColor: theme.sky },
            ]}
          >
            <Text style={[typography.caption, { color: theme.skySoftText, textAlign: 'center' }]}>
              Privacy-first V1: microphone permission is off. Tap an answer tile below!
            </Text>
          </View>
        ) : null}

        <View
          style={[
            styles.stageCard,
            {
              backgroundColor: theme.surface,
              borderColor: feedback === 'correct' ? theme.success : theme.borderSubtle,
              boxShadow: calmFocusMode ? undefined : clay.cardShadow,
            },
          ]}
        >
          <Text
            style={[
              typography.display,
              getDyslexiaTextStyle(dyslexiaSpacing, 38),
              { color: theme.text, textAlign: 'center' },
            ]}
          >
            {puzzle.prompt}
          </Text>
          <Text
            style={[
              typography.body,
              getDyslexiaTextStyle(dyslexiaSpacing, 22),
              { color: theme.textMuted, textAlign: 'center' },
            ]}
          >
            {feedback === 'correct'
              ? 'Awesome job!'
              : feedback === 'tryAgain'
                ? 'Almost! Take another gentle look.'
                : puzzle.subtitle}
          </Text>

          {feedback === 'tryAgain' ? (
            <JiggyMascot
              mood="curious"
              size="sm"
              circular
              message="Almost! Take another gentle look — tap Hint if you want a clue!"
            />
          ) : null}

          {puzzle.useAppleVisual ? (
            <Image
              source={STITCH_IMAGES.mathApples}
              style={styles.appleStageImg}
              contentFit="cover"
            />
          ) : puzzle.targetCount ? (
            <View style={styles.dotsWrap}>
              {Array.from({ length: puzzle.targetCount }, (_, i) => (
                <View
                  key={i}
                  style={[styles.dot, { backgroundColor: puzzle.targetColorHex }]}
                />
              ))}
            </View>
          ) : puzzle.targetDisplayText ? (
            <View
              style={[
                styles.equationPill,
                {
                  backgroundColor:
                    puzzle.domain === 'phonics' ? theme.magicSoft : theme.primarySoft,
                },
              ]}
            >
              <Text
                style={[
                  typography.display,
                  getDyslexiaTextStyle(dyslexiaSpacing, 38),
                  { color: theme.text },
                ]}
              >
                {puzzle.targetDisplayText}
              </Text>
            </View>
          ) : puzzle.targetShape ? (
            <ShapeGlyph
              shape={puzzle.targetShape}
              color={puzzle.targetColorHex}
              size={84}
            />
          ) : null}
        </View>

        <View style={styles.optionsGrid}>
          {puzzle.options.map((opt) => {
            const isCorrectShown =
              feedback === 'correct' && opt.id === puzzle.correctOptionId;
            return (
              <ClayButton
                key={opt.id}
                variant={isCorrectShown ? 'success' : 'surface'}
                size="lg"
                accessibilityLabel={opt.label}
                onPress={() => void handleOptionPress(opt.id)}
                style={styles.optionBtn}
                contentStyle={styles.optionCap}
              >
                {opt.displayText ? (
                  <Text
                    maxFontSizeMultiplier={1.25}
                    style={{
                      fontFamily: fonts.headline,
                      fontSize: opt.displayText.length > 2 ? 28 : 38,
                      color: isCorrectShown ? theme.successText : theme.text,
                      fontVariant: ['tabular-nums'],
                    }}
                  >
                    {opt.displayText}
                  </Text>
                ) : opt.shape ? (
                  <View style={styles.shapeChoice}>
                    <ShapeGlyph shape={opt.shape} color={opt.colorHex} size={50} />
                    <Text
                      style={[
                        typography.labelMd,
                        { color: isCorrectShown ? theme.successText : theme.textMuted },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </View>
                ) : null}
              </ClayButton>
            );
          })}
        </View>

        {feedback === 'correct' && seq + 1 < TOTAL_ROUNDS ? (
          <ClayButton
            variant="success"
            size="lg"
            icon="arrowRight"
            iconPosition="right"
            label="Next Question!"
            fullWidth
            onPress={() => setSeq((prev) => prev + 1)}
          />
        ) : null}
      </ScrollView>

      <ClaySheet visible={hintOpen} onDismiss={() => setHintOpen(false)}>
        <View style={styles.hintBody}>
          <Image
            source={STITCH_IMAGES.jiggyHint}
            style={styles.hintImg}
            contentFit="cover"
          />
          <Text style={[typography.title, { color: theme.text, textAlign: 'center' }]}>
            Jiggy&apos;s Friendly Hint
          </Text>
          <Text
            style={[
              typography.bodyLg,
              getDyslexiaTextStyle(dyslexiaSpacing, 26),
              { color: theme.textMuted, textAlign: 'center' },
            ]}
          >
            {puzzle.hintText}
          </Text>
          <ClayButton
            variant="primary"
            size="lg"
            label="Got It!"
            fullWidth
            onPress={() => setHintOpen(false)}
          />
        </View>
      </ClaySheet>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  hudRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  iconCap: {
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.full,
    borderWidth: 2,
  },
  progressTrack: {
    height: 14,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: radius.full,
  },
  toolsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  infoBanner: {
    borderRadius: radius.md,
    borderWidth: 1.5,
    padding: spacing.sm,
  },
  stageCard: {
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    borderWidth: 3,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.sm + 2,
  },
  appleStageImg: {
    width: '100%',
    height: 185,
    borderRadius: radius.lg,
  },
  dotsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm + 4,
    paddingVertical: spacing.md,
  },
  dot: {
    width: 34,
    height: 34,
    borderRadius: 17,
  },
  equationPill: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
  },
  optionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm + 4,
  },
  optionBtn: {
    width: '47%',
    flexGrow: 1,
  },
  optionCap: {
    minHeight: 110,
  },
  shapeChoice: {
    alignItems: 'center',
    gap: 6,
  },
  hintBody: {
    alignSelf: 'stretch',
    alignItems: 'center',
    gap: spacing.md,
  },
  hintImg: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
});
