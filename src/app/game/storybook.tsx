import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/app-icon';
import { ClayButton } from '@/components/clay-button';
import { STITCH_IMAGES } from '@/constants/stitch-images';
import { recordCompletedSkill } from '@/db/sqlite';
import { STORYBOOK_PAGES } from '@/engine/puzzleGenerator';
import { LANGUAGE_META, speakPrompt, stopSpeech } from '@/services/audio';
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

function stripPunct(w: string): string {
  return w.replace(/[^a-zA-Z]/g, '').toUpperCase();
}

/**
 * Read-Along Storybook with:
 * - Real word-by-word karaoke highlight sync (TTS onBoundary + gentle fallback timer)
 * - Play / Stop narration toggle & stopSpeech() cleanup on page change / unmount
 * - One-time +5 Stars bonus per page (blocks infinite Back/Forward farming)
 * - Live English <-> Home Language translation strip
 * - Distinct per-page scene badge & SM-2/SQLite mastery write on completion
 */
export default function ReadAlongStorybookScreen() {
  const insets = useSafeAreaInsets();
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const dyslexiaSpacing = useAppStore((s) => s.dyslexiaSpacing);
  const soundEnabled = useAppStore((s) => s.soundEnabled);
  const gentleVoicePacing = useAppStore((s) => s.gentleVoicePacing);
  const activeChildId = useAppStore((s) => s.activeChildId);
  const saveLocalProgress = useAppStore((s) => s.consentFlags.saveLocalProgress);
  const progress = useAppStore(selectActiveProgress);
  const claimStoryPageBonus = useAppStore((s) => s.claimStoryPageBonus);
  const recordVictory = useAppStore((s) => s.recordVictory);
  const theme = getThemePalette(calmFocusMode);

  const [readMode, setReadMode] = useState<'auto' | 'self'>('auto');
  const [showNative, setShowNative] = useState(progress.bilingualLang !== 'en');
  const [pageIdx, setPageIdx] = useState(0);
  const [activeWordIdx, setActiveWordIdx] = useState<number | null>(null);
  const [isReading, setIsReading] = useState(false);
  const [bonusToast, setBonusToast] = useState(false);

  const karaokeTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const boundarySeenRef = useRef(false);
  const page = STORYBOOK_PAGES[pageIdx];
  const bonusAlreadyClaimed = progress.claimedStoryPages.includes(page.id);
  const homeLang = progress.bilingualLang;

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
      void stopSpeech();
    };
  }, []);

  const wordStarts = page.words.reduce<number[]>((acc, w, idx) => {
    if (idx === 0) return [0];
    return [...acc, acc[idx - 1] + page.words[idx - 1].length + 1];
  }, []);

  const handleToggleReadPage = async () => {
    if (isReading) {
      stopNarration();
      return;
    }
    if (!soundEnabled) return;

    setIsReading(true);
    setActiveWordIdx(0);
    boundarySeenRef.current = false;

    const line = page.spokenLine;
    // Fallback karaoke progression if device TTS does not fire onBoundary events.
    const stepMs = gentleVoicePacing || calmFocusMode ? 520 : 420;
    let cursor = 0;
    if (karaokeTimerRef.current) clearInterval(karaokeTimerRef.current);
    karaokeTimerRef.current = setInterval(() => {
      if (boundarySeenRef.current) return;
      cursor += 1;
      if (cursor < page.words.length) {
        setActiveWordIdx(cursor);
      }
    }, stepMs);

    const started = await speakPrompt(line, {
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
      onDone: () => {
        if (karaokeTimerRef.current) {
          clearInterval(karaokeTimerRef.current);
          karaokeTimerRef.current = null;
        }
        setIsReading(false);
        setActiveWordIdx(null);
      },
      onStopped: () => {
        if (karaokeTimerRef.current) {
          clearInterval(karaokeTimerRef.current);
          karaokeTimerRef.current = null;
        }
        setIsReading(false);
      },
      onError: () => {
        if (karaokeTimerRef.current) {
          clearInterval(karaokeTimerRef.current);
          karaokeTimerRef.current = null;
        }
        setIsReading(false);
      },
    });
    if (!started) {
      stopNarration();
    }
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
      const granted = claimStoryPageBonus(page.id, 5);
      if (granted) setBonusToast(true);
    }
  };

  const persistStoryCompletion = async () => {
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
        skillId: 'phonics-storybook-jungle',
        skillLabel: 'Read-Along Storybook',
        domain: 'phonics',
      });
    } catch {
      // Non-blocking save.
    }
  };

  const handlePageChange = async (delta: number) => {
    stopNarration();
    setBonusToast(false);
    const next = pageIdx + delta;
    if (next >= STORYBOOK_PAGES.length) {
      await persistStoryCompletion();
      recordVictory({
        starsEarned: 35,
        skills: ['Read-Along Story', 'Sight Words'],
        title: 'Story Finished!',
        domain: 'phonics',
      });
      router.replace('/game/victory');
      return;
    }
    if (next >= 0) {
      setPageIdx(next);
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
          style={{ width: 50 }}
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

        {homeLang !== 'en' ? (
          <ClayButton
            variant={showNative ? 'sky' : 'surface'}
            size="sm"
            accessibilityLabel="Toggle home language translation"
            onPress={() => setShowNative((v) => !v)}
            contentStyle={styles.iconCap}
            style={{ width: 50 }}
          >
            <AppIcon
              name="globe"
              size={20}
              color={showNative ? theme.skyText : theme.text}
            />
          </ClayButton>
        ) : (
          <View style={{ width: 50 }} />
        )}
      </View>

      {/* Story Illustration with Distinct Per-Page Scene Badge */}
      <View
        style={[
          styles.heroCard,
          {
            borderColor: page.sceneAccent,
            boxShadow: calmFocusMode ? undefined : clay.cardShadow,
          },
        ]}
      >
        <Image
          source={STITCH_IMAGES.jiggyStorybookJungle}
          style={styles.storyImg}
          contentFit="cover"
        />
        <View
          style={[
            styles.scenePill,
            { backgroundColor: page.sceneTint, borderColor: page.sceneAccent },
          ]}
        >
          <AppIcon name={page.sceneIcon} size={16} color={page.sceneAccent} />
          <Text style={[typography.caption, { color: page.sceneAccent }]}>
            {page.sceneCaption}
          </Text>
        </View>
        {bonusToast || bonusAlreadyClaimed ? (
          <View
            style={[
              styles.bonusBadge,
              { backgroundColor: theme.primary, borderColor: theme.primaryLip },
            ]}
          >
            <AppIcon name="star" size={16} color={theme.primaryText} />
            <Text style={[typography.caption, { color: theme.primaryText }]}>
              {bonusToast ? '+5 Stars!' : 'Bonus Earned'}
            </Text>
          </View>
        ) : null}
      </View>

      {/* Interactive Karaoke Story Words */}
      <View
        style={[
          styles.wordsCard,
          {
            backgroundColor: theme.surface,
            borderColor: theme.borderSubtle,
          },
        ]}
      >
        <Text style={[typography.caption, { color: theme.textMuted, textAlign: 'center' }]}>
          Tap any word to hear it · Page {pageIdx + 1} of {STORYBOOK_PAGES.length}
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
                    getDyslexiaTextStyle(dyslexiaSpacing, 36),
                    {
                      fontFamily: fonts.headline,
                      fontSize: 28,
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

        {showNative && homeLang !== 'en' ? (
          <View
            style={[
              styles.translationStrip,
              { backgroundColor: theme.skySoft, borderColor: theme.sky },
            ]}
          >
            <Text style={[typography.caption, { color: theme.skySoftText }]}>
              {LANGUAGE_META[homeLang].label}: {page.bilingualSummary[homeLang]}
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
          onPress={() => void handlePageChange(-1)}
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
                ? 'Stop Reading'
                : readMode === 'auto'
                  ? 'Read Aloud'
                  : 'Help Read'
          }
          onPress={() => void handleToggleReadPage()}
          style={{ flex: 1 }}
        />

        <ClayButton
          variant="success"
          size="lg"
          accessibilityLabel={pageIdx + 1 >= STORYBOOK_PAGES.length ? 'Finish story' : 'Next page'}
          onPress={() => void handlePageChange(1)}
          contentStyle={styles.iconCap}
          style={{ width: 64 }}
        >
          <AppIcon name="chevronRight" size={28} color={theme.successText} />
        </ClayButton>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.lg,
    gap: spacing.lg,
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
    borderWidth: 1.5,
    padding: 4,
    gap: 4,
  },
  modeBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.full,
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
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.md,
    borderWidth: 2,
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
});
