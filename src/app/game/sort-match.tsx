import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/app-icon';
import { BuddyHintBubble } from '@/components/buddy-hint-bubble';
import { ClayButton } from '@/components/clay-button';
import { ClaySheet } from '@/components/clay-sheet';
import { MissingVoiceNotice } from '@/components/gentle-system-banner';
import { ShapeGlyph } from '@/components/shape-glyph';
import { SpeakerButton } from '@/components/speaker-button';
import { STITCH_IMAGES } from '@/constants/stitch-images';
import { getMasteryRecords, upsertLessonState, upsertMasteryRecord } from '@/db/sqlite';
import {
  FEEDBACK_PHRASES,
  generateSortMatchPuzzle,
  type MathVisualKind,
  type SortMatchPuzzle,
} from '@/engine/puzzleGenerator';
import {
  computeNextSM2,
  createInitialMastery,
  gradeFromOutcome,
  selectDueSkills,
  type MasteryDomain,
} from '@/engine/srsEngine';
import { detectVoiceAvailability, speakPrompt, stopSpeech } from '@/services/audio';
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
  touchTarget,
  typography,
  type ThemePalette,
} from '@/theme/tokens';

const TOTAL_ROUNDS = 5;

function getPastelTileStyle(idx: number, theme: ThemePalette) {
  const list = [
    { bg: theme.playSoft, border: theme.playLip, fg: theme.playSoftText },
    { bg: theme.successSoft, border: theme.successLip, fg: theme.successSoftText },
    { bg: theme.skySoft, border: theme.skyLip, fg: theme.skySoftText },
    { bg: theme.magicSoft, border: theme.magicLip, fg: theme.magicSoftText },
  ];
  return list[idx % list.length];
}

function CountableToken({
  kind,
  size,
  theme,
  placeholder = false,
}: {
  kind: MathVisualKind;
  size: number;
  theme: ThemePalette;
  placeholder?: boolean;
}) {
  if (placeholder) {
    return (
      <View
        style={[
          styles.placeholderToken,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: theme.primarySoft,
            borderColor: theme.primaryLip,
          },
        ]}
      >
        <Text style={[typography.labelMd, { color: theme.primaryTextOnLight }]}>?</Text>
      </View>
    );
  }
  if (kind === 'apples') {
    return (
      <Image
        source={STITCH_IMAGES.apple3d}
        style={{ width: size, height: size, borderRadius: size / 2 }}
        contentFit="cover"
      />
    );
  }
  if (kind === 'stars') {
    return (
      <View
        style={[
          styles.iconToken,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: theme.primarySoft,
          },
        ]}
      >
        <AppIcon name="star" size={Math.round(size * 0.68)} color={theme.primaryLip} />
      </View>
    );
  }
  if (kind === 'rocks') {
    return (
      <View
        style={[
          styles.rockToken,
          {
            width: size,
            height: Math.round(size * 0.8),
            backgroundColor: theme.playSoft,
            borderColor: theme.playLip,
          },
        ]}
      />
    );
  }
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: theme.play,
        borderWidth: 2,
        borderColor: theme.playLip,
      }}
    />
  );
}

/**
 * Flows 4 & 5: Unified Math Puzzle (Stitch 18) + English & Kannada Word/Phonics (Stitch 19).
 * - Missing-addend (4 + ? = 9) + standard (a + b = ?) with glowing dashed drop-zone -> leaf green
 * - Dynamic countable scaffolding (apples, stars, dots, canyon rocks) for every math/count puzzle
 * - Kid-safe EN | ಕನ್ನಡ script toggle pill + letter/akshara slot assembly (A P P ? E / ಸೇ ?)
 * - Fixed SM-2 double-penalization: records a wrong outcome AT MOST ONCE per round
 * - Runtime voice availability check flags missing regional TTS non-blockingly for Phase 3
 */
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
  const languageMode = useAppStore((s) => s.languageMode);
  const setLanguageMode = useAppStore((s) => s.setLanguageMode);
  const missingVoiceLang = useAppStore((s) => s.missingVoiceLang);
  const setMissingVoiceLang = useAppStore((s) => s.setMissingVoiceLang);
  const recordVictory = useAppStore((s) => s.recordVictory);
  const completeTrailStep = useAppStore((s) => s.completeTrailStep);
  const progress = useAppStore(selectActiveProgress);
  const theme = getThemePalette(calmFocusMode);

  const [seq, setSeq] = useState(0);
  const [puzzle, setPuzzle] = useState<SortMatchPuzzle | null>(null);
  const [loading, setLoading] = useState(true);
  const [dbError, setDbError] = useState<string | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [hintOpen, setHintOpen] = useState(false);
  const [usedHint, setUsedHint] = useState(false);
  const [selectedValue, setSelectedValue] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<'idle' | 'tryAgain' | 'correct'>('idle');
  const [masteredSkills, setMasteredSkills] = useState<string[]>([]);

  const isSubmittingRef = useRef(false);
  const nextTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dueQueueRef = useRef<string[]>([]);
  // Ensures SM-2 wrong-answer lapse is written AT MOST ONCE per question round.
  const recordedWrongForSeqRef = useRef<number | null>(null);

  const scriptLang: 'en' | 'kn' = languageMode === 'en' ? 'en' : 'kn';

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
      setSelectedValue(null);
      setFeedback('idle');
      recordedWrongForSeqRef.current = null;
      isSubmittingRef.current = false;

      const speakLang = next.wordPhonics ? scriptLang : progress.bilingualLang;
      const spokenLine = next.wordPhonics
        ? next.wordPhonics[scriptLang].spoken
        : next.spokenPrompt[progress.bilingualLang] ?? next.spokenPrompt.en;
      const voiceStatus = await detectVoiceAvailability(speakLang);
      if (active) {
        setMissingVoiceLang(voiceStatus.fallbackToEnglish ? speakLang : null);
      }
      void speakPrompt(spokenLine, {
        language: speakLang,
        soundEnabled,
        gentlePacing: gentleVoicePacing || calmFocusMode,
        onMissingVoice: (l) => setMissingVoiceLang(l),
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

  const handleToggleScript = (next: 'en' | 'kn') => {
    setLanguageMode(next === 'en' ? 'en' : 'bilingual');
    setSelectedValue(null);
    setFeedback('idle');
    if (puzzle?.wordPhonics) {
      const line = puzzle.wordPhonics[next].spoken;
      void detectVoiceAvailability(next).then((status) => {
        setMissingVoiceLang(status.fallbackToEnglish ? next : null);
      });
      void speakPrompt(line, {
        language: next,
        soundEnabled,
        gentlePacing: gentleVoicePacing || calmFocusMode,
        onMissingVoice: (l) => setMissingVoiceLang(l),
      });
    }
  };

  const handleListenWord = async () => {
    if (!puzzle) return;
    const targetLang = puzzle.wordPhonics ? scriptLang : progress.bilingualLang;
    const line = puzzle.wordPhonics
      ? puzzle.wordPhonics[scriptLang].spoken
      : puzzle.spokenPrompt[progress.bilingualLang] ?? puzzle.spokenPrompt.en;
    const status = await detectVoiceAvailability(targetLang);
    setMissingVoiceLang(status.fallbackToEnglish ? targetLang : null);
    void speakPrompt(line, {
      language: targetLang,
      soundEnabled: true,
      gentlePacing: gentleVoicePacing || calmFocusMode,
      onMissingVoice: (l) => setMissingVoiceLang(l),
    });
  };

  const activeWordSpec = puzzle?.wordPhonics ? puzzle.wordPhonics[scriptLang] : null;
  const displayedOptions = activeWordSpec
    ? activeWordSpec.choices.map((choice, idx) => ({
        id: `wp-${choice}`,
        label: choice,
        displayText: choice,
        idx,
      }))
    : (puzzle?.options ?? []).map((opt, idx) => ({
        ...opt,
        idx,
      }));
  const activeCorrectId = activeWordSpec ? `wp-${activeWordSpec.answer}` : puzzle?.correctOptionId;

  const handleOptionPress = async (optionId: string, labelText: string) => {
    if (!puzzle || feedback === 'correct' || isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);

    const feedbackLang = puzzle.wordPhonics ? scriptLang : progress.bilingualLang;
    const phrases = FEEDBACK_PHRASES[feedbackLang] ?? FEEDBACK_PHRASES.en;

    try {
      if (optionId === activeCorrectId) {
        setFeedback('correct');
        setSelectedValue(labelText);
        const nextSkills = masteredSkills.includes(puzzle.skillLabel)
          ? masteredSkills
          : [...masteredSkills, puzzle.skillLabel];
        setMasteredSkills(nextSkills);
        await persistSM2(puzzle, true, nextAttempts);
        void speakPrompt(phrases.correct, {
          language: feedbackLang,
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
          nextTimerRef.current = setTimeout(() => router.replace('/game/victory'), 600);
        }
      } else {
        setFeedback('tryAgain');
        // Bug Fix: record SM-2 lapse AT MOST ONCE per question round.
        if (recordedWrongForSeqRef.current !== seq) {
          recordedWrongForSeqRef.current = seq;
          await persistSM2(puzzle, false, nextAttempts);
        }
        void speakPrompt(phrases.wrong, {
          language: feedbackLang,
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

  const isMathAdd = puzzle.domain === 'addition' && puzzle.leftAddend && puzzle.rightAddend;
  const isMissingAddend = puzzle.equationMode === 'missing-addend';
  const visualKind: MathVisualKind = puzzle.visualKind ?? 'dots';
  const hintBuddy =
    puzzle.domain === 'phonics'
      ? 'coco'
      : puzzle.domain === 'addition' || puzzle.domain === 'counting'
        ? 'hoppy'
        : 'rexy';
  const activeHintText = activeWordSpec ? activeWordSpec.hint : puzzle.hintText;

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
        {/* Top Bar: Back, Segmented Star Progress OR EN|ಕನ್ನಡ Toggle, Speaker */}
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
            style={{ width: touchTarget.min }}
          >
            <AppIcon name="back" size={24} color={theme.text} />
          </ClayButton>

          {puzzle.domain === 'phonics' && puzzle.wordPhonics ? (
            <View
              style={[
                styles.langToggle,
                { backgroundColor: theme.surface, borderColor: theme.borderSubtle },
              ]}
            >
              {(['en', 'kn'] as const).map((code) => {
                const active = scriptLang === code;
                return (
                  <Pressable
                    key={code}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    onPress={() => handleToggleScript(code)}
                    style={[
                      styles.langSegBtn,
                      active && {
                        backgroundColor: theme.primary,
                        borderColor: theme.primaryLip,
                        borderWidth: 1.5,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        typography.labelMd,
                        { color: active ? theme.primaryText : theme.textMuted },
                      ]}
                    >
                      {code === 'en' ? 'EN' : 'ಕನ್ನಡ'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : (
            <View
              accessibilityLabel={`Round ${seq + 1} of ${TOTAL_ROUNDS}`}
              style={[
                styles.starsTrack,
                { backgroundColor: theme.surface, borderColor: theme.borderSubtle },
              ]}
            >
              {Array.from({ length: TOTAL_ROUNDS }, (_, i) => {
                const done = i < seq || (i === seq && feedback === 'correct');
                return done ? (
                  <AppIcon key={i} name="star" size={20} color={theme.primaryLip} />
                ) : (
                  <View
                    key={i}
                    style={[
                      styles.progressDot,
                      {
                        backgroundColor:
                          i === seq ? theme.primary : theme.surfaceMuted,
                      },
                    ]}
                  />
                );
              })}
            </View>
          )}

          <SpeakerButton
            testID={activeWordSpec ? undefined : 'phonics-speaker-btn'}
            compact
            text={
              activeWordSpec
                ? activeWordSpec.spoken
                : puzzle.spokenPrompt[progress.bilingualLang] ?? puzzle.spokenPrompt.en
            }
          />
        </View>

        {dbError ? (
          <View
            style={[
              styles.infoBanner,
              { backgroundColor: theme.playSoft, borderColor: theme.playLip },
            ]}
          >
            <Text style={[typography.caption, { color: theme.playTextOnLight, textAlign: 'center' }]}>
              {dbError}
            </Text>
          </View>
        ) : null}

        {missingVoiceLang ? (
          <MissingVoiceNotice
            lang={missingVoiceLang}
            onPressHelp={() => router.push('/parent/offline-status?section=voices')}
          />
        ) : null}

        {/* Visual Scaffolding Stage */}
        {isMathAdd ? (
          <View
            style={[
              styles.stageCard,
              {
                backgroundColor: theme.canvasSky,
                borderColor: feedback === 'correct' ? theme.success : theme.borderSubtle,
                boxShadow: calmFocusMode ? undefined : clay.cardShadow,
              },
            ]}
          >
            <View
              style={[
                styles.scafBadge,
                { backgroundColor: theme.skySoft, borderColor: theme.sky },
              ]}
            >
              <Text style={[typography.labelMd, { color: theme.skySoftText }]}>
                {isMissingAddend
                  ? `Count to make ${puzzle.totalSum}`
                  : `${puzzle.leftAddend} + ${puzzle.rightAddend}`}
              </Text>
            </View>

            {/* Grouped Dynamic Countable Objects */}
            <View style={styles.groupsRow}>
              <View style={[styles.tokenGroup, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
                {Array.from({ length: puzzle.leftAddend ?? 0 }, (_, i) => (
                  <CountableToken key={`l-${i}`} kind={visualKind} size={32} theme={theme} />
                ))}
              </View>
              <Text style={[typography.title, { color: theme.textMuted }]}>+</Text>
              <View style={[styles.tokenGroup, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
                {Array.from({ length: puzzle.rightAddend ?? 0 }, (_, i) => (
                  <CountableToken
                    key={`r-${i}`}
                    kind={visualKind}
                    size={32}
                    theme={theme}
                    placeholder={isMissingAddend && feedback !== 'correct'}
                  />
                ))}
              </View>
            </View>

            <Text
              style={[
                typography.body,
                getDyslexiaTextStyle(dyslexiaSpacing, 22),
                { color: theme.textMuted, textAlign: 'center' },
              ]}
            >
              {feedback === 'correct'
                ? `Yay! ${puzzle.leftAddend} + ${puzzle.rightAddend} = ${puzzle.totalSum}!`
                : puzzle.subtitle}
            </Text>

            {/* Equation Display with Glowing Dashed Drop-Zone Slot */}
            <View style={styles.equationRow}>
              <View style={[styles.eqTile, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
                <Text style={[typography.title, styles.num, { color: theme.text }]}>
                  {puzzle.leftAddend}
                </Text>
              </View>
              <Text style={[typography.title, { color: theme.textMuted }]}>+</Text>
              {isMissingAddend ? (
                <View
                  testID="math-drop-zone"
                  style={[
                    styles.dropSlot,
                    {
                      backgroundColor:
                        feedback === 'correct' ? theme.success : theme.primarySoft,
                      borderColor:
                        feedback === 'correct' ? theme.successLip : theme.primaryLip,
                      borderStyle: feedback === 'correct' ? 'solid' : 'dashed',
                    },
                  ]}
                >
                  <Text style={[typography.title, styles.num, { color: theme.text }]}>
                    {feedback === 'correct' ? (selectedValue ?? puzzle.rightAddend) : '?'}
                  </Text>
                </View>
              ) : (
                <View style={[styles.eqTile, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
                  <Text style={[typography.title, styles.num, { color: theme.text }]}>
                    {puzzle.rightAddend}
                  </Text>
                </View>
              )}
              <Text style={[typography.title, { color: theme.textMuted }]}>=</Text>
              {isMissingAddend ? (
                <View style={[styles.eqTile, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
                  <Text style={[typography.title, styles.num, { color: theme.text }]}>
                    {puzzle.totalSum}
                  </Text>
                </View>
              ) : (
                <View
                  testID="math-drop-zone"
                  style={[
                    styles.dropSlot,
                    {
                      backgroundColor:
                        feedback === 'correct' ? theme.success : theme.primarySoft,
                      borderColor:
                        feedback === 'correct' ? theme.successLip : theme.primaryLip,
                      borderStyle: feedback === 'correct' ? 'solid' : 'dashed',
                    },
                  ]}
                >
                  <Text style={[typography.title, styles.num, { color: theme.text }]}>
                    {feedback === 'correct' ? (selectedValue ?? puzzle.totalSum) : '?'}
                  </Text>
                </View>
              )}
            </View>
          </View>
        ) : activeWordSpec && puzzle.wordPhonics ? (
          /* Stitch 19: Word & Phonics Illustration + Letter/Akshara Slots */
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
            <View style={[styles.wordImgFrame, { backgroundColor: theme.canvasSky, borderColor: theme.borderSubtle }]}>
              <Image
                source={STITCH_IMAGES[puzzle.wordPhonics.imageKey]}
                style={styles.wordImg}
                contentFit="cover"
              />
            </View>

            <ClayButton
              testID="phonics-speaker-btn"
              variant="sky"
              icon="speaker"
              label={scriptLang === 'kn' ? 'Listen (ಕನ್ನಡ)' : 'Listen to the word'}
              onPress={() => void handleListenWord()}
            />

            <View style={styles.wordSlotsRow}>
              {activeWordSpec.slots.map((ch, idx) => {
                const isMissing = idx === activeWordSpec.missingIndex;
                const filled = isMissing && feedback === 'correct';
                return (
                  <View
                    key={`${scriptLang}-${idx}`}
                    style={[
                      styles.letterSlot,
                      {
                        backgroundColor: filled
                          ? theme.success
                          : isMissing
                            ? theme.primarySoft
                            : theme.canvasWarm,
                        borderColor: filled
                          ? theme.successLip
                          : isMissing
                            ? theme.primaryLip
                            : theme.borderSubtle,
                        borderStyle: isMissing && !filled ? 'dashed' : 'solid',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        typography.heading,
                        { color: theme.text, fontFamily: fonts.headline, fontSize: 26 },
                      ]}
                    >
                      {filled ? activeWordSpec.answer : ch}
                    </Text>
                  </View>
                );
              })}
            </View>

            <Text
              style={[
                typography.body,
                getDyslexiaTextStyle(dyslexiaSpacing, 22),
                { color: theme.textMuted, textAlign: 'center' },
              ]}
            >
              {feedback === 'correct'
                ? `Awesome! ${activeWordSpec.word}!`
                : 'Tap the missing sound tile below!'}
            </Text>
          </View>
        ) : (
          /* Counting / Colors / Shapes / Digraphs Stage */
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
              {feedback === 'correct' ? 'Awesome job!' : puzzle.subtitle}
            </Text>

            {puzzle.targetCount ? (
              <View style={styles.dotsWrap}>
                {Array.from({ length: puzzle.targetCount }, (_, i) => (
                  <CountableToken
                    key={i}
                    kind={visualKind}
                    size={38}
                    theme={theme}
                  />
                ))}
              </View>
            ) : puzzle.targetDisplayText ? (
              <View style={[styles.equationPill, { backgroundColor: theme.magicSoft }]}>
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
              <ShapeGlyph shape={puzzle.targetShape} color={puzzle.targetColorHex} size={84} />
            ) : null}
          </View>
        )}

        {/* Corner Buddy Hint Bubble (tap for gentle Hint sheet) */}
        <BuddyHintBubble
          buddyId={feedback === 'tryAgain' ? 'jiggy' : hintBuddy}
          message={
            feedback === 'tryAgain'
              ? 'Almost! Take another gentle look — tap me for a clue!'
              : feedback === 'correct'
                ? 'Woohoo! Spot on!'
                : 'Need a friendly clue? Tap me anytime!'
          }
          onPress={() => {
            setUsedHint(true);
            setHintOpen(true);
          }}
        />

        {/* Lower-Half 2×2 Pastel-Tinted Claymorphic Answer Dock */}
        <View style={styles.optionsGrid}>
          {displayedOptions.map((opt) => {
            const pastel = getPastelTileStyle(opt.idx, theme);
            const isCorrectShown = feedback === 'correct' && opt.id === activeCorrectId;
            return (
              <Pressable
                key={opt.id}
                testID={`math-option-${opt.idx}`}
                accessibilityRole="button"
                accessibilityLabel={opt.label}
                onPress={() => void handleOptionPress(opt.id, opt.displayText ?? opt.label)}
                style={({ pressed }) => [
                  styles.answerTile,
                  {
                    backgroundColor: isCorrectShown ? theme.success : pastel.bg,
                    borderColor: isCorrectShown ? theme.successLip : pastel.border,
                    borderBottomWidth: pressed ? 2 : clay.lipDepth,
                    transform: [{ translateY: pressed ? 3 : 0 }],
                    boxShadow: calmFocusMode ? undefined : clay.buttonShadow,
                  },
                ]}
              >
                {opt.displayText ? (
                  <Text
                    maxFontSizeMultiplier={1.25}
                    style={{
                      fontFamily: fonts.headline,
                      fontSize: opt.displayText.length > 2 ? 26 : 36,
                      color: isCorrectShown ? theme.successText : pastel.fg,
                      fontVariant: ['tabular-nums'],
                    }}
                  >
                    {opt.displayText}
                  </Text>
                ) : 'shape' in opt && opt.shape ? (
                  <View style={styles.shapeChoice}>
                    <ShapeGlyph shape={opt.shape} color={opt.colorHex} size={50} />
                    <Text
                      style={[
                        typography.labelMd,
                        { color: isCorrectShown ? theme.successText : pastel.fg },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </View>
                ) : null}
              </Pressable>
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
            style={[styles.hintImg, { borderColor: theme.surface }]}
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
            {activeHintText}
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
  starsTrack: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    minHeight: touchTarget.min,
    borderRadius: radius.full,
    borderWidth: 2,
  },
  progressDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  langToggle: {
    flexDirection: 'row',
    borderRadius: radius.full,
    borderWidth: 2,
    padding: 3,
    gap: 4,
    minHeight: touchTarget.min,
    alignItems: 'center',
  },
  langSegBtn: {
    minHeight: touchTarget.min,
    minWidth: touchTarget.min,
    paddingHorizontal: 12,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoBanner: {
    borderRadius: radius.md,
    borderWidth: 1.5,
    padding: spacing.sm,
  },
  stageCard: {
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    borderWidth: 2.5,
    borderBottomWidth: 5,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.sm + 4,
  },
  scafBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.full,
    borderWidth: 1.5,
  },
  groupsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    width: '100%',
  },
  tokenGroup: {
    flex: 1,
    minHeight: 74,
    borderRadius: radius.lg,
    borderWidth: 2,
    padding: spacing.sm,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  placeholderToken: {
    borderWidth: 2,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconToken: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  rockToken: {
    borderRadius: 12,
    borderWidth: 2,
  },
  equationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 2,
  },
  eqTile: {
    minWidth: 52,
    minHeight: 56,
    borderRadius: radius.md,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  dropSlot: {
    minWidth: 56,
    minHeight: 56,
    borderRadius: radius.md,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  num: {
    fontVariant: ['tabular-nums'],
  },
  wordImgFrame: {
    width: 140,
    height: 140,
    borderRadius: radius.xl,
    borderWidth: 2.5,
    overflow: 'hidden',
  },
  wordImg: {
    width: '100%',
    height: '100%',
  },
  wordSlotsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  letterSlot: {
    minWidth: 52,
    minHeight: 58,
    paddingHorizontal: 10,
    borderRadius: radius.md,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm + 2,
    paddingVertical: spacing.sm,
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
  answerTile: {
    width: '47%',
    flexGrow: 1,
    minHeight: 96,
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.sm,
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
  },
});
