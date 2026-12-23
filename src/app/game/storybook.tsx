import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/app-icon';
import { ClayButton } from '@/components/clay-button';
import { GentleCelebrationOverlay } from '@/components/gentle-celebration-overlay';
import { STITCH_IMAGES } from '@/constants/stitch-images';
import { recordCompletedSkill } from '@/db/sqlite';
import { LEVELED_STORIES } from '@/engine/puzzleGenerator';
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
  touchTarget,
  typography,
} from '@/theme/tokens';

function stripPunct(w: string): string {
  return w.replace(/[^a-zA-Z]/g, '').toUpperCase();
}

/**
 * Flow 7: Leveled Short Stories & Comprehension Check (Stitch 10 & 22).
 * - 3 leveled bilingual short stories (EN + ಕನ್ನಡ) with distinct per-page illustrations
 * - Interactive tap-to-giggle hotspot on each page
 * - Read to Me / I'll Read toggle (minHeight 56px) with karaoke word highlight
 * - 1-question mini comprehension check (3 visual+text answer cards) -> GentleCelebrationOverlay
 */
export default function ReadAlongStorybookScreen() {
  const insets = useSafeAreaInsets();
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const dyslexiaSpacing = useAppStore((s) => s.dyslexiaSpacing);
  const soundEnabled = useAppStore((s) => s.soundEnabled);
  const gentleVoicePacing = useAppStore((s) => s.gentleVoicePacing);
  const languageMode = useAppStore((s) => s.languageMode);
  const setLanguageMode = useAppStore((s) => s.setLanguageMode);
  const activeChildId = useAppStore((s) => s.activeChildId);
  const saveLocalProgress = useAppStore((s) => s.consentFlags.saveLocalProgress);
  const progress = useAppStore(selectActiveProgress);
  const claimStoryPageBonus = useAppStore((s) => s.claimStoryPageBonus);
  const recordVictory = useAppStore((s) => s.recordVictory);
  const systemReduced = useReducedMotion();
  const theme = getThemePalette(calmFocusMode);

  const [storyIdx, setStoryIdx] = useState(0);
  const [readMode, setReadMode] = useState<'auto' | 'self'>('auto');
  const [pageIdx, setPageIdx] = useState(0);
  const [showQuiz, setShowQuiz] = useState(false);
  const [quizFeedback, setQuizFeedback] = useState<'idle' | 'tryAgain' | 'correct'>('idle');
  const [showCelebration, setShowCelebration] = useState(false);
  const [activeWordIdx, setActiveWordIdx] = useState<number | null>(null);
  const [isReading, setIsReading] = useState(false);
  const [hotspotToast, setHotspotToast] = useState<string | null>(null);

  const karaokeTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const boundarySeenRef = useRef(false);
  const giggleScale = useSharedValue(1);

  const story = LEVELED_STORIES[storyIdx];
  const page = story.pages[pageIdx];
  const showKannada = languageMode !== 'en';
  const bonusClaimed = progress.claimedStoryPages.includes(page.id);

  const stopNarration = () => {
    if (karaokeTimerRef.current) {
      clearInterval(karaokeTimerRef.current);
      karaokeTimerRef.current = null;
    }
    setIsReading(false);
    setActiveWordIdx(null);
    void stopSpeech();
  };

  useEffect(() => {
    return () => {
      if (karaokeTimerRef.current) clearInterval(karaokeTimerRef.current);
      cancelAnimation(giggleScale);
      void stopSpeech();
    };
  }, [giggleScale]);

  const giggleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: giggleScale.get() }],
  }));

  const wordStarts = page.words.reduce<number[]>((acc, w, idx) => {
    if (idx === 0) return [0];
    return [...acc, acc[idx - 1] + page.words[idx - 1].length + 1];
  }, []);

  const handleSelectStory = (idx: number) => {
    stopNarration();
    setStoryIdx(idx);
    setPageIdx(0);
    setShowQuiz(false);
    setQuizFeedback('idle');
    setHotspotToast(null);
  };

  const handleHotspotTap = () => {
    if (!calmFocusMode && !systemReduced) {
      giggleScale.set(
        withSequence(
          withTiming(1.04, { duration: 110 }),
          withSpring(1, { duration: 280, dampingRatio: 0.65 }),
        ),
      );
    }
    setHotspotToast(page.hotspotLine);
    void speakPrompt(page.hotspotLine, {
      language: 'en',
      gentlePacing: gentleVoicePacing || calmFocusMode,
      soundEnabled,
    });
  };

  const handleToggleReadPage = async () => {
    if (isReading) {
      stopNarration();
      return;
    }
    if (!soundEnabled) return;
    setIsReading(true);
    setActiveWordIdx(0);
    boundarySeenRef.current = false;

    const stepMs = gentleVoicePacing || calmFocusMode ? 520 : 420;
    let cursor = 0;
    if (karaokeTimerRef.current) clearInterval(karaokeTimerRef.current);
    karaokeTimerRef.current = setInterval(() => {
      if (boundarySeenRef.current) return;
      cursor += 1;
      if (cursor < page.words.length) setActiveWordIdx(cursor);
    }, stepMs);

    const started = await speakPrompt(page.spokenLine, {
      language: 'en',
      gentlePacing: gentleVoicePacing || calmFocusMode,
      soundEnabled,
      onBoundaryChar: (charIndex) => {
        boundarySeenRef.current = true;
        let idx = 0;
        for (let i = 0; i < wordStarts.length; i += 1) {
          if (wordStarts[i] <= charIndex) idx = i;
        }
        setActiveWordIdx(idx);
      },
      onDone: () => stopNarration(),
      onStopped: () => stopNarration(),
      onError: () => stopNarration(),
    });
    if (!started) stopNarration();
  };

  const handleTapWord = (word: string, idx: number) => {
    stopNarration();
    setActiveWordIdx(idx);
    void speakPrompt(word.replace(/[^a-zA-Z]/g, ''), {
      language: 'en',
      gentlePacing: gentleVoicePacing || calmFocusMode,
      soundEnabled,
    });
    if (stripPunct(word) === stripPunct(page.highlightWord)) {
      claimStoryPageBonus(page.id, 5);
    }
  };

  const handlePageChange = (delta: number) => {
    stopNarration();
    setHotspotToast(null);
    const next = pageIdx + delta;
    if (next >= story.pages.length) {
      setShowQuiz(true);
      setQuizFeedback('idle');
      void speakPrompt(story.quiz.question, {
        language: 'en',
        gentlePacing: gentleVoicePacing || calmFocusMode,
        soundEnabled,
      });
      return;
    }
    if (next >= 0) setPageIdx(next);
  };

  const handleAnswerQuiz = async (optionId: string) => {
    if (optionId === story.quiz.correctOptionId) {
      setQuizFeedback('correct');
      if (
        saveLocalProgress &&
        activeChildId &&
        activeChildId !== EPHEMERAL_CHILD_ID
      ) {
        try {
          await recordCompletedSkill({
            childId: activeChildId,
            skillId: story.skillId,
            skillLabel: `Story: ${story.title}`,
            domain: 'phonics',
          });
        } catch {
          // Non-blocking save.
        }
      }
      recordVictory({
        starsEarned: 35,
        skills: [story.title, 'Story Comprehension'],
        title: 'Story Finished!',
        domain: 'phonics',
      });
      setShowCelebration(true);
    } else {
      setQuizFeedback('tryAgain');
      void speakPrompt('Almost! Think about who was on the pages together!', {
        language: 'en',
        gentlePacing: gentleVoicePacing || calmFocusMode,
        soundEnabled,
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
      {/* Header */}
      <View style={styles.headerRow}>
        <ClayButton
          variant="surface"
          size="sm"
          accessibilityLabel="Back to Play Map"
          onPress={() => {
            stopNarration();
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
            { backgroundColor: theme.surfaceMuted, borderColor: theme.borderSubtle },
          ]}
        >
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: readMode === 'auto' }}
            onPress={() => {
              stopNarration();
              setReadMode('auto');
            }}
            style={[
              styles.modeBtn,
              readMode === 'auto' && { backgroundColor: theme.primary },
            ]}
          >
            <Text style={[typography.caption, { color: theme.text }]}>Read to Me</Text>
          </Pressable>
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: readMode === 'self' }}
            onPress={() => {
              stopNarration();
              setReadMode('self');
            }}
            style={[
              styles.modeBtn,
              readMode === 'self' && { backgroundColor: theme.surface },
            ]}
          >
            <Text style={[typography.caption, { color: theme.text }]}>I&apos;ll Read</Text>
          </Pressable>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Toggle Kannada text"
          onPress={() => setLanguageMode(showKannada ? 'en' : 'bilingual')}
          style={[
            styles.langPill,
            {
              backgroundColor: showKannada ? theme.skySoft : theme.surface,
              borderColor: showKannada ? theme.sky : theme.borderSubtle,
            },
          ]}
        >
          <Text style={[typography.caption, { color: showKannada ? theme.skySoftText : theme.text }]}>
            {showKannada ? 'EN·ಕ' : 'EN'}
          </Text>
        </Pressable>
      </View>

      {/* Multi-Story Selector (3 Leveled Bilingual Stories) */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.storyStrip}
      >
        {LEVELED_STORIES.map((item, idx) => {
          const active = idx === storyIdx;
          return (
            <Pressable
              key={item.id}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => handleSelectStory(idx)}
              style={[
                styles.storyChip,
                {
                  backgroundColor: active ? theme.magicSoft : theme.surface,
                  borderColor: active ? theme.magic : theme.borderSubtle,
                },
              ]}
            >
              <Text style={[typography.labelMd, { color: active ? theme.magicSoftText : theme.text }]}>
                {item.title}
              </Text>
              <Text style={[typography.caption, { color: theme.textMuted }]}>
                {showKannada ? item.knTitle : item.levelLabel}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {showQuiz ? (
        /* Stitch 22: End-of-Story Mini Comprehension Check */
        <View
          style={[
            styles.quizCard,
            {
              backgroundColor: theme.canvasSky,
              borderColor: theme.sky,
              boxShadow: calmFocusMode ? undefined : clay.cardShadow,
            },
          ]}
        >
          <View style={[styles.badgePill, { backgroundColor: theme.magicSoft, borderColor: theme.magic }]}>
            <Text style={[typography.caption, { color: theme.magicSoftText }]}>
              Story Check · 1 Quick Question
            </Text>
          </View>
          <Text
            style={[
              typography.title,
              getDyslexiaTextStyle(dyslexiaSpacing, 32),
              { color: theme.text, textAlign: 'center' },
            ]}
          >
            {story.quiz.question}
          </Text>
          {showKannada ? (
            <Text style={[typography.bodyBold, { color: theme.skySoftText, textAlign: 'center' }]}>
              {story.quiz.knQuestion}
            </Text>
          ) : null}

          {quizFeedback === 'tryAgain' ? (
            <View style={[styles.hotspotBanner, { backgroundColor: theme.primarySoft, borderColor: theme.primaryLip }]}>
              <Text style={[typography.caption, { color: theme.primaryText, textAlign: 'center' }]}>
                Almost! Look at the pictures and try again!
              </Text>
            </View>
          ) : null}

          <View style={{ gap: spacing.sm, width: '100%' }}>
            {story.quiz.options.map((opt) => (
              <Pressable
                key={opt.id}
                accessibilityRole="button"
                accessibilityLabel={opt.label}
                onPress={() => void handleAnswerQuiz(opt.id)}
                style={[
                  styles.quizOption,
                  {
                    backgroundColor:
                      quizFeedback === 'correct' && opt.id === story.quiz.correctOptionId
                        ? theme.successSoft
                        : theme.surface,
                    borderColor:
                      quizFeedback === 'correct' && opt.id === story.quiz.correctOptionId
                        ? theme.success
                        : theme.borderSubtle,
                  },
                ]}
              >
                <Image
                  source={STITCH_IMAGES[opt.imageKey]}
                  style={styles.quizThumb}
                  contentFit="cover"
                />
                <View style={{ flex: 1 }}>
                  <Text style={[typography.heading, { color: theme.text }]}>{opt.label}</Text>
                  {showKannada ? (
                    <Text style={[typography.caption, { color: theme.textMuted }]}>
                      {opt.knLabel}
                    </Text>
                  ) : null}
                </View>
              </Pressable>
            ))}
          </View>

          <ClayButton
            variant="surface"
            size="sm"
            icon="back"
            label="Back to Story Pages"
            onPress={() => setShowQuiz(false)}
          />
        </View>
      ) : (
        <>
          {/* Distinct Per-Page Illustration with Tap-to-Giggle Hotspot */}
          <Animated.View style={giggleStyle}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${page.sceneCaption}. ${page.hotspotLabel}`}
              onPress={handleHotspotTap}
              style={[
                styles.heroCard,
                {
                  borderColor: theme.sky,
                  boxShadow: calmFocusMode ? undefined : clay.cardShadow,
                },
              ]}
            >
              <Image
                source={STITCH_IMAGES[page.imageKey]}
                style={styles.storyImg}
                contentFit="cover"
              />
              <View
                style={[
                  styles.scenePill,
                  { backgroundColor: theme.surface, borderColor: theme.borderSubtle },
                ]}
              >
                <AppIcon name="sparkle" size={16} color={theme.magic} />
                <Text style={[typography.caption, { color: theme.text }]}>
                  {page.sceneCaption} · {page.hotspotLabel}
                </Text>
              </View>
              {bonusClaimed ? (
                <View
                  style={[
                    styles.bonusBadge,
                    { backgroundColor: theme.primary, borderColor: theme.primaryLip },
                  ]}
                >
                  <AppIcon name="star" size={16} color={theme.primaryText} />
                  <Text style={[typography.caption, { color: theme.primaryText }]}>+5★</Text>
                </View>
              ) : null}
            </Pressable>
          </Animated.View>

          {hotspotToast ? (
            <View
              style={[
                styles.hotspotBanner,
                { backgroundColor: theme.primarySoft, borderColor: theme.primaryLip },
              ]}
            >
              <Text style={[typography.labelMd, { color: theme.primaryText, textAlign: 'center' }]}>
                {hotspotToast}
              </Text>
            </View>
          ) : null}

          {/* Karaoke Story Words */}
          <View
            style={[
              styles.wordsCard,
              { backgroundColor: theme.surface, borderColor: theme.borderSubtle },
            ]}
          >
            <Text style={[typography.caption, { color: theme.textMuted, textAlign: 'center' }]}>
              Tap any word to hear it · Page {pageIdx + 1} of {story.pages.length}
            </Text>
            <View style={styles.wordsWrap}>
              {page.words.map((word, idx) => {
                const isActive = activeWordIdx === idx;
                const isTarget = stripPunct(word) === stripPunct(page.highlightWord);
                return (
                  <Pressable
                    key={`${page.id}-${idx}`}
                    accessibilityRole="button"
                    accessibilityLabel={word}
                    onPress={() => handleTapWord(word, idx)}
                    style={[
                      styles.wordChip,
                      {
                        backgroundColor: isActive
                          ? theme.primary
                          : isTarget
                            ? theme.magicSoft
                            : theme.canvasWarm,
                        borderColor: isActive
                          ? theme.primaryLip
                          : isTarget
                            ? theme.magic
                            : 'transparent',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        getDyslexiaTextStyle(dyslexiaSpacing, 34),
                        {
                          fontFamily: fonts.headline,
                          fontSize: 26,
                          color: isActive
                            ? theme.primaryText
                            : isTarget
                              ? theme.magicSoftText
                              : theme.text,
                        },
                      ]}
                    >
                      {word}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {showKannada ? (
              <View
                style={[
                  styles.translationStrip,
                  { backgroundColor: theme.skySoft, borderColor: theme.sky },
                ]}
              >
                <Text style={[typography.bodyBold, { color: theme.skySoftText, textAlign: 'center' }]}>
                  ಕನ್ನಡ: {page.knText}
                </Text>
              </View>
            ) : null}
          </View>

          {/* Navigation Bar */}
          <View style={styles.navRow}>
            <ClayButton
              variant="surface"
              size="lg"
              accessibilityLabel="Previous page"
              disabled={pageIdx === 0}
              onPress={() => handlePageChange(-1)}
              contentStyle={styles.iconCap}
              style={{ width: 64 }}
            >
              <AppIcon name="back" size={28} color={pageIdx === 0 ? theme.disabledText : theme.text} />
            </ClayButton>

            <ClayButton
              variant={isReading ? 'play' : 'sky'}
              size="lg"
              icon={isReading ? 'stop' : soundEnabled ? 'speaker' : 'mute'}
              disabled={!soundEnabled && !isReading}
              label={
                !soundEnabled
                  ? 'Muted'
                  : isReading
                    ? 'Stop'
                    : readMode === 'auto'
                      ? 'Read to Me'
                      : 'Help Read'
              }
              onPress={() => void handleToggleReadPage()}
              style={{ flex: 1 }}
            />

            <ClayButton
              testID="story-next-btn"
              variant="success"
              size="lg"
              accessibilityLabel={pageIdx + 1 >= story.pages.length ? 'Open Story Quiz' : 'Next page'}
              onPress={() => handlePageChange(1)}
              contentStyle={styles.iconCap}
              style={{ width: 64 }}
            >
              <AppIcon name="chevronRight" size={28} color={theme.successText} />
            </ClayButton>
          </View>
        </>
      )}

      <GentleCelebrationOverlay
        visible={showCelebration}
        buddyId={story.buddyId}
        title="Story Star!"
        message={`You finished ${story.title} and answered the quiz!`}
        starsEarned={35}
        wonderStars={3}
        ctaLabel="Continue Trail"
        onContinue={() => {
          setShowCelebration(false);
          router.replace('/(tabs)/map');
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
    gap: spacing.xs + 2,
  },
  iconCap: {
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  modeToggle: {
    flexDirection: 'row',
    borderRadius: radius.full,
    borderWidth: 1.5,
    padding: 3,
    gap: 3,
  },
  modeBtn: {
    minHeight: touchTarget.min,
    paddingHorizontal: 12,
    borderRadius: radius.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
  langPill: {
    minHeight: touchTarget.min,
    minWidth: touchTarget.min,
    paddingHorizontal: 10,
    borderRadius: radius.full,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  storyStrip: {
    gap: spacing.sm,
    paddingVertical: 2,
  },
  storyChip: {
    minHeight: touchTarget.min,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderBottomWidth: 4,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    justifyContent: 'center',
  },
  heroCard: {
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    borderWidth: 3,
    overflow: 'hidden',
    position: 'relative',
  },
  storyImg: {
    width: '100%',
    height: 240,
  },
  scenePill: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.full,
    borderWidth: 2,
  },
  bonusBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.full,
    borderWidth: 2,
  },
  hotspotBanner: {
    borderRadius: radius.lg,
    borderWidth: 2,
    padding: spacing.sm + 2,
  },
  wordsCard: {
    borderRadius: radius.xl,
    borderWidth: 2,
    padding: spacing.lg,
    gap: spacing.md,
  },
  wordsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  wordChip: {
    minHeight: touchTarget.min,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.md,
    borderWidth: 2,
    justifyContent: 'center',
  },
  translationStrip: {
    borderRadius: radius.md,
    borderWidth: 1.5,
    padding: spacing.sm,
    alignItems: 'center',
  },
  navRow: {
    flexDirection: 'row',
    gap: spacing.sm + 2,
    alignItems: 'center',
  },
  quizCard: {
    borderRadius: radius.xl,
    borderWidth: 2.5,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.md,
  },
  badgePill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.full,
    borderWidth: 1.5,
  },
  quizOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 76,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderBottomWidth: 5,
    padding: spacing.sm + 2,
  },
  quizThumb: {
    width: 56,
    height: 56,
    borderRadius: radius.md,
  },
});
