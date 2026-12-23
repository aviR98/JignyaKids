import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { AppIcon } from '@/components/app-icon';
import { BuddyHintBubble } from '@/components/buddy-hint-bubble';
import { ClayButton } from '@/components/clay-button';
import { GentleCelebrationOverlay } from '@/components/gentle-celebration-overlay';
import { SpeakerButton } from '@/components/speaker-button';
import { STITCH_IMAGES } from '@/constants/stitch-images';
import { recordCompletedSkill } from '@/db/sqlite';
import { WORD_FLASHCARD_PUZZLES } from '@/engine/puzzleGenerator';
import { speakPrompt, stopSpeech } from '@/services/audio';
import { EPHEMERAL_CHILD_ID, useAppStore } from '@/store/useAppStore';
import {
  clay,
  fonts,
  getThemePalette,
  motion,
  radius,
  spacing,
  touchTarget,
  typography,
} from '@/theme/tokens';

function DraggableLetterTile({
  letter,
  disabled,
  onPick,
  reduced,
}: {
  letter: string;
  disabled: boolean;
  onPick: (letter: string) => void;
  reduced: boolean;
}) {
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const theme = getThemePalette(calmFocusMode);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const active = useSharedValue(0);

  const pan = usePanGesture({
    minDistance: 8,
    maxPointers: 1,
    enabled: !disabled,
    onActivate: () => {
      active.set(1);
    },
    onUpdate: (e) => {
      tx.set(e.translationX);
      ty.set(e.translationY);
    },
    onDeactivate: (e) => {
      active.set(0);
      if (e.translationY < -36) {
        scheduleOnRN(onPick, letter);
      }
      tx.set(reduced ? 0 : withSpring(0, motion.claySpring));
      ty.set(reduced ? 0 : withSpring(0, motion.claySpring));
    },
  });

  const animStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: tx.get() },
      { translateY: ty.get() },
      { scale: active.get() ? 1.06 : 1 },
    ],
    zIndex: active.get() ? 20 : 1,
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={animStyle}>
        <Pressable
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={`Letter ${letter}. Tap or drag up`}
          onPress={() => onPick(letter)}
          style={[
            styles.letterTile,
            {
              opacity: disabled ? 0.35 : 1,
              backgroundColor: disabled ? theme.surfaceMuted : theme.primarySoft,
              borderColor: disabled ? theme.borderSubtle : theme.primaryLip,
              boxShadow: calmFocusMode || disabled ? undefined : clay.buttonShadow,
            },
          ]}
        >
          <Text style={[styles.tileText, { color: theme.text }]}>{letter}</Text>
        </Pressable>
      </Animated.View>
    </GestureDetector>
  );
}

/**
 * Flow 6 (Stitch 29): Image-to-Word Flashcard Puzzle.
 * - Spell BEAR/FROG/DUCK + Kannada equivalents (ಕರಡಿ/ಕಪ್ಪೆ/ಬಾತು).
 * - Drag-up OR single-tap letter/akshara tiles + Undo/Reset.
 */
export default function WordFlashcardScreen() {
  const insets = useSafeAreaInsets();
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const soundEnabled = useAppStore((s) => s.soundEnabled);
  const gentleVoicePacing = useAppStore((s) => s.gentleVoicePacing);
  const languageMode = useAppStore((s) => s.languageMode);
  const setLanguageMode = useAppStore((s) => s.setLanguageMode);
  const activeChildId = useAppStore((s) => s.activeChildId);
  const saveLocalProgress = useAppStore((s) => s.consentFlags.saveLocalProgress);
  const recordVictory = useAppStore((s) => s.recordVictory);
  const systemReduced = useReducedMotion();
  const theme = getThemePalette(calmFocusMode);

  const [wordIdx, setWordIdx] = useState(0);
  const [placedLetters, setPlacedLetters] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);

  const scriptLang: 'en' | 'kn' = languageMode === 'en' ? 'en' : 'kn';
  const entry = WORD_FLASHCARD_PUZZLES[wordIdx % WORD_FLASHCARD_PUZZLES.length];
  const spec = entry[scriptLang];

  useEffect(() => {
    return () => {
      void stopSpeech();
    };
  }, []);

  const resetWord = (nextIdx: number) => {
    setWordIdx(nextIdx);
    setPlacedLetters([]);
    setFeedback(null);
    setShowCelebration(false);
  };

  const handleToggleLang = (next: 'en' | 'kn') => {
    setLanguageMode(next === 'en' ? 'en' : 'bilingual');
    setPlacedLetters([]);
    setFeedback(null);
  };

  const handlePickLetter = async (letter: string) => {
    const nextPos = placedLetters.length;
    if (nextPos >= spec.letters.length) return;

    const expected = spec.letters[nextPos];
    if (letter === expected) {
      const nextPlaced = [...placedLetters, letter];
      setPlacedLetters(nextPlaced);
      setFeedback(`Nice! "${letter}" fits!`);
      if (nextPlaced.length === spec.letters.length) {
        void speakPrompt(spec.word, {
          language: scriptLang,
          soundEnabled,
          gentlePacing: gentleVoicePacing || calmFocusMode,
        });
        if (saveLocalProgress && activeChildId && activeChildId !== EPHEMERAL_CHILD_ID) {
          try {
            await recordCompletedSkill({
              childId: activeChildId,
              skillId: `${entry.skillId}-${scriptLang}`,
              skillLabel: `Spell ${entry.en.word}`,
              domain: 'spelling',
            });
          } catch {
            // Non-blocking save.
          }
        }
        recordVictory({
          starsEarned: 30,
          skills: [`Spelled ${spec.word}`],
          title: `Spelled ${spec.word}!`,
          domain: 'phonics',
        });
        setShowCelebration(true);
      }
    } else {
      setFeedback(`Good try! Listen softly for the next sound in ${spec.word}.`);
      void speakPrompt(spec.word, {
        language: scriptLang,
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

        <View style={[styles.langToggle, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
          {(['en', 'kn'] as const).map((code) => {
            const active = scriptLang === code;
            return (
              <Pressable
                key={code}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => handleToggleLang(code)}
                style={[
                  styles.langBtn,
                  active && { backgroundColor: theme.primary, borderColor: theme.primaryLip, borderWidth: 1.5 },
                ]}
              >
                <Text style={[typography.labelMd, { color: active ? theme.primaryText : theme.textMuted }]}>
                  {code === 'en' ? 'EN' : 'ಕನ್ನಡ'}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <SpeakerButton compact text={spec.word} />
      </View>

      {/* Reference Animal Card */}
      <View
        style={[
          styles.heroCard,
          {
            backgroundColor: theme.surface,
            borderColor: theme.borderSubtle,
            boxShadow: calmFocusMode ? undefined : clay.cardShadow,
          },
        ]}
      >
        <Image
          source={STITCH_IMAGES[entry.imageKey]}
          style={styles.animalImg}
          contentFit="cover"
        />
        <Text style={[typography.caption, { color: theme.skyTextOnLight }]}>
          {spec.letters.length}-TILE WORD · DRAG UP OR TAP
        </Text>
      </View>

      {/* Drop-Zone Letter / Akshara Slots */}
      <View style={styles.slotsRow}>
        {spec.letters.map((_, idx) => {
          const filled = idx < placedLetters.length;
          const isNext = idx === placedLetters.length;
          return (
            <View
              key={`slot-${idx}`}
              style={[
                styles.dropSlot,
                {
                  backgroundColor: filled
                    ? theme.success
                    : isNext
                      ? theme.primarySoft
                      : theme.canvasSky,
                  borderColor: filled
                    ? theme.successLip
                    : isNext
                      ? theme.primaryLip
                      : theme.borderSubtle,
                  borderStyle: filled ? 'solid' : 'dashed',
                },
              ]}
            >
              <Text style={[styles.tileText, { color: theme.text }]}>
                {filled ? placedLetters[idx] : '?'}
              </Text>
            </View>
          );
        })}
      </View>

      {feedback ? (
        <View style={[styles.feedbackBox, { backgroundColor: theme.skySoft, borderColor: theme.sky }]}>
          <Text style={[typography.labelMd, { color: theme.skySoftText, textAlign: 'center' }]}>
            {feedback}
          </Text>
        </View>
      ) : null}

      {/* Scattered Alphabet / Akshara Flashcards */}
      <View style={styles.trayRow}>
        {spec.tray.map((letter, idx) => (
          <DraggableLetterTile
            key={`${entry.id}-${scriptLang}-${idx}`}
            letter={letter}
            disabled={placedLetters.includes(letter)}
            onPick={(l) => void handlePickLetter(l)}
            reduced={calmFocusMode || systemReduced}
          />
        ))}
      </View>

      <ClayButton
        variant="surface"
        size="sm"
        icon="undo"
        label="Reset Tiles"
        disabled={placedLetters.length === 0}
        onPress={() => {
          setPlacedLetters([]);
          setFeedback(null);
        }}
      />

      <BuddyHintBubble buddyId="coco" message={spec.hint} />

      <GentleCelebrationOverlay
        visible={showCelebration}
        buddyId="coco"
        title={`You spelled ${spec.word}!`}
        message="Coco loved spelling this word with you!"
        starsEarned={30}
        wonderStars={3}
        ctaLabel="Next Animal Word"
        onContinue={() => resetWord(wordIdx + 1)}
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
  langToggle: {
    flexDirection: 'row',
    borderRadius: radius.full,
    borderWidth: 2,
    padding: 3,
    gap: 4,
  },
  langBtn: {
    minHeight: touchTarget.min,
    minWidth: touchTarget.min,
    paddingHorizontal: 12,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCard: {
    borderRadius: radius.xl,
    borderWidth: 2.5,
    padding: spacing.md,
    alignItems: 'center',
    gap: spacing.sm,
  },
  animalImg: {
    width: 156,
    height: 156,
    borderRadius: radius.xl,
  },
  slotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  dropSlot: {
    minWidth: 64,
    minHeight: 68,
    paddingHorizontal: 10,
    borderRadius: radius.lg,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  feedbackBox: {
    borderRadius: radius.md,
    borderWidth: 1.5,
    padding: spacing.sm,
  },
  trayRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.md,
    minHeight: 84,
  },
  letterTile: {
    minWidth: 68,
    minHeight: 72,
    paddingHorizontal: 12,
    borderRadius: radius.lg,
    borderWidth: 2.5,
    borderBottomWidth: clay.lipDepth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileText: {
    fontFamily: fonts.headline,
    fontSize: 28,
  },
});
