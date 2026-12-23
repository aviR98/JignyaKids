import * as Haptics from 'expo-haptics';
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
import { BuddyHintBubble } from '@/components/buddy-hint-bubble';
import { ClayButton } from '@/components/clay-button';
import { GentleCelebrationOverlay } from '@/components/gentle-celebration-overlay';
import { STITCH_IMAGES } from '@/constants/stitch-images';
import { recordCompletedSkill } from '@/db/sqlite';
import { RHYME_RECITALS } from '@/engine/puzzleGenerator';
import { speakPrompt, stopSpeech } from '@/services/audio';
import {
  EPHEMERAL_CHILD_ID,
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

type SpeedPreset = { label: '0.5x' | '1x' | '1.5x'; rate: number; stepMs: number };

const SPEED_PRESETS: readonly SpeedPreset[] = [
  { label: '0.5x', rate: 0.48, stepMs: 720 },
  { label: '1x', rate: 0.85, stepMs: 440 },
  { label: '1.5x', rate: 1.22, stepMs: 300 },
];

/**
 * Flow 8: Interactive Karaoke Rhyme Recitals (Stitch 21 — Locked Option A: Zero-Permission).
 * - Listen & Sing-Along + Tap-Rhythm pad (ZERO RECORD_AUDIO / NSMicrophoneUsageDescription).
 * - 3-way speed toggle (0.5x | 1x | 1.5x) wired directly to expo-speech rate.
 * - 4-line storybook lyric card with bright yellow karaoke pill word/line highlight.
 * - Finishes into GentleCelebrationOverlay + SM-2 phonics record.
 */
export default function RhymeRecitalScreen() {
  const insets = useSafeAreaInsets();
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const dyslexiaSpacing = useAppStore((s) => s.dyslexiaSpacing);
  const soundEnabled = useAppStore((s) => s.soundEnabled);
  const languageMode = useAppStore((s) => s.languageMode);
  const activeChildId = useAppStore((s) => s.activeChildId);
  const saveLocalProgress = useAppStore((s) => s.consentFlags.saveLocalProgress);
  const recordVictory = useAppStore((s) => s.recordVictory);
  const systemReduced = useReducedMotion();
  const theme = getThemePalette(calmFocusMode);

  const [rhymeIdx, setRhymeIdx] = useState(0);
  const [speedIdx, setSpeedIdx] = useState(1); // default 1x
  const [playing, setPlaying] = useState(false);
  const [activeLineIdx, setActiveLineIdx] = useState<number | null>(null);
  const [activeWordIdx, setActiveWordIdx] = useState<number | null>(null);
  const [tapBeats, setTapBeats] = useState(0);
  const [showCelebration, setShowCelebration] = useState(false);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const boundarySeenRef = useRef(false);
  const padScale = useSharedValue(1);

  const rhyme = RHYME_RECITALS[rhymeIdx];
  const speed = SPEED_PRESETS[speedIdx];
  const fullText = rhyme.lines.map((l) => l.text).join(' ');

  const stopPlayback = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setPlaying(false);
    setActiveLineIdx(null);
    setActiveWordIdx(null);
    void stopSpeech();
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      cancelAnimation(padScale);
      void stopSpeech();
    };
  }, [padScale]);

  const padAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: padScale.get() }],
  }));

  const finishRecital = async () => {
    if (
      saveLocalProgress &&
      activeChildId &&
      activeChildId !== EPHEMERAL_CHILD_ID
    ) {
      try {
        await recordCompletedSkill({
          childId: activeChildId,
          skillId: rhyme.skillId,
          skillLabel: `Rhyme: ${rhyme.title}`,
          domain: 'phonics',
        });
      } catch {
        // Non-blocking save.
      }
    }
    recordVictory({
      starsEarned: 25,
      skills: [rhyme.title, 'Rhythm & Speaking'],
      title: 'Rhyme Complete!',
      domain: 'phonics',
    });
    setShowCelebration(true);
  };

  const handleListen = async () => {
    if (playing) {
      stopPlayback();
      return;
    }
    if (!soundEnabled) return;

    setPlaying(true);
    setActiveLineIdx(0);
    setActiveWordIdx(0);
    boundarySeenRef.current = false;

    const lineWordLists = rhyme.lines.map((l) => l.text.split(' '));
    const flatMeta: { lineIdx: number; wordIdx: number; startChar: number }[] = [];
    let cursorChar = 0;
    lineWordLists.forEach((words, lIdx) => {
      words.forEach((w, wIdx) => {
        flatMeta.push({ lineIdx: lIdx, wordIdx: wIdx, startChar: cursorChar });
        cursorChar += w.length + 1;
      });
    });

    let cursor = 0;
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      if (boundarySeenRef.current) return;
      cursor += 1;
      if (cursor < flatMeta.length) {
        setActiveLineIdx(flatMeta[cursor].lineIdx);
        setActiveWordIdx(flatMeta[cursor].wordIdx);
      }
    }, speed.stepMs);

    const started = await speakPrompt(fullText, {
      language: 'en',
      rate: speed.rate,
      pitch: 1.06,
      soundEnabled,
      onBoundaryChar: (charIndex) => {
        boundarySeenRef.current = true;
        let hit = flatMeta[0];
        for (const item of flatMeta) {
          if (item.startChar <= charIndex) hit = item;
        }
        setActiveLineIdx(hit.lineIdx);
        setActiveWordIdx(hit.wordIdx);
      },
      onDone: () => {
        stopPlayback();
        void finishRecital();
      },
      onStopped: () => stopPlayback(),
      onError: () => stopPlayback(),
    });
    if (!started) stopPlayback();
  };

  const handleTapRhythm = () => {
    if (!calmFocusMode && !systemReduced) {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      padScale.set(
        withSequence(
          withTiming(0.94, { duration: 80 }),
          withSpring(1, { duration: 220, dampingRatio: 0.7 }),
        ),
      );
    }
    const nextBeats = tapBeats + 1;
    setTapBeats(nextBeats);
    if (nextBeats === 8 && !playing) {
      void finishRecital();
    }
  };

  const handleSwitchRhyme = (idx: number) => {
    stopPlayback();
    setRhymeIdx(idx);
    setTapBeats(0);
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
      {/* Top Bar: Back + 3-Way Speed Toggle Pill (0.5x | 1x | 1.5x) */}
      <View style={styles.headerRow}>
        <ClayButton
          variant="surface"
          size="sm"
          accessibilityLabel="Back to Play Map"
          onPress={() => {
            stopPlayback();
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
            styles.speedPill,
            { backgroundColor: theme.surface, borderColor: theme.borderSubtle },
          ]}
        >
          {SPEED_PRESETS.map((preset, idx) => {
            const active = idx === speedIdx;
            return (
              <Pressable
                key={preset.label}
                testID={`rhyme-speed-${preset.label}`}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`Speed ${preset.label}`}
                onPress={() => {
                  stopPlayback();
                  setSpeedIdx(idx);
                }}
                style={[
                  styles.speedBtn,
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
                  {preset.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Rhyme Selector */}
      <View style={styles.rhymeTabs}>
        {RHYME_RECITALS.map((entry, idx) => {
          const active = idx === rhymeIdx;
          return (
            <Pressable
              key={entry.id}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => handleSwitchRhyme(idx)}
              style={[
                styles.rhymeChip,
                {
                  backgroundColor: active ? theme.magicSoft : theme.surface,
                  borderColor: active ? theme.magic : theme.borderSubtle,
                },
              ]}
            >
              <Text style={[typography.labelMd, { color: active ? theme.magicSoftText : theme.text }]}>
                {entry.title}
              </Text>
              {languageMode !== 'en' ? (
                <Text style={[typography.caption, { color: theme.textMuted }]}>
                  {entry.knTitle}
                </Text>
              ) : null}
            </Pressable>
          );
        })}
      </View>

      {/* 4-Line Storybook Karaoke Lyric Card */}
      <View
        style={[
          styles.lyricCard,
          {
            backgroundColor: theme.surface,
            borderColor: theme.borderSubtle,
            boxShadow: calmFocusMode ? undefined : clay.cardShadow,
          },
        ]}
      >
        <View style={[styles.sceneFrame, { backgroundColor: theme.bedtimeEnd, borderColor: theme.borderSubtle }]}>
          <Image
            source={STITCH_IMAGES[rhyme.imageKey]}
            style={styles.sceneImg}
            contentFit="cover"
          />
        </View>

        <View style={styles.linesWrap}>
          {rhyme.lines.map((line, lIdx) => {
            const words = line.text.split(' ');
            const isLineActive = activeLineIdx === lIdx;
            return (
              <View key={lIdx} style={styles.lineRow}>
                {words.map((word, wIdx) => {
                  const isWordActive = isLineActive && activeWordIdx === wIdx;
                  const isRhymeHighlight = word === line.highlightWord && !playing;
                  return (
                    <View
                      key={`${lIdx}-${wIdx}`}
                      style={[
                        styles.wordPill,
                        {
                          backgroundColor: isWordActive
                            ? theme.primary
                            : isRhymeHighlight
                              ? theme.primarySoft
                              : 'transparent',
                          borderColor: isWordActive ? theme.primaryLip : 'transparent',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          getDyslexiaTextStyle(dyslexiaSpacing, 32),
                          {
                            fontFamily: fonts.headline,
                            fontSize: 22,
                            color: isWordActive ? theme.primaryText : theme.text,
                          },
                        ]}
                      >
                        {word}
                      </Text>
                    </View>
                  );
                })}
              </View>
            );
          })}
        </View>

        {languageMode !== 'en' ? (
          <View style={[styles.knNote, { backgroundColor: theme.skySoft, borderColor: theme.sky }]}>
            <Text style={[typography.caption, { color: theme.skySoftText, textAlign: 'center' }]}>
              ಕನ್ನಡ: {rhyme.knSummary}
            </Text>
          </View>
        ) : null}
      </View>

      <BuddyHintBubble
        buddyId={rhyme.buddyId}
        message={
          playing
            ? 'Sing along with me! Tap the beat pad!'
            : 'Tap Listen to hear the rhyme, or tap Sing & Tap for rhythm!'
        }
      />

      {/* Recitation Dock (Zero-Permission Listen & Sing-Along + Tap-Rhythm) */}
      <View style={styles.dockRow}>
        <ClayButton
          variant="surface"
          size="md"
          icon="refresh"
          label="Replay"
          onPress={() => {
            stopPlayback();
            setTapBeats(0);
            void handleListen();
          }}
          style={{ flex: 1 }}
        />

        <Animated.View style={[padAnimStyle, { flex: 1.2 }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Sing and tap rhythm pad. ${tapBeats} beats tapped`}
            onPress={handleTapRhythm}
            style={[
              styles.rhythmPad,
              {
                backgroundColor: theme.primary,
                borderColor: theme.primaryLip,
                boxShadow: calmFocusMode ? undefined : clay.buttonShadow,
              },
            ]}
          >
            <AppIcon name="music" size={28} color={theme.primaryText} />
            <Text style={[typography.labelMd, { color: theme.primaryText }]}>
              Sing &amp; Tap{tapBeats > 0 ? ` (${tapBeats})` : '!'}
            </Text>
          </Pressable>
        </Animated.View>

        <ClayButton
          variant={playing ? 'play' : 'sky'}
          size="md"
          icon={playing ? 'stop' : soundEnabled ? 'speaker' : 'mute'}
          label={playing ? 'Stop' : 'Listen'}
          disabled={!soundEnabled && !playing}
          onPress={() => void handleListen()}
          style={{ flex: 1 }}
        />
      </View>

      {/* Honest Zero-Permission Privacy Note */}
      <View style={styles.privacyRow}>
        <AppIcon name="shield" size={16} color={theme.successTextOnLight} />
        <Text style={[typography.caption, { color: theme.textMuted }]}>
          Listen &amp; Sing-Along Mode · Zero mic permission or recording
        </Text>
      </View>

      <GentleCelebrationOverlay
        visible={showCelebration}
        buddyId={rhyme.buddyId}
        title="Lovely Singing!"
        message={`You sang ${rhyme.title} with ${tapBeats > 0 ? `${tapBeats} rhythm taps!` : 'great rhythm!'}`}
        starsEarned={25}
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
    gap: spacing.sm,
  },
  iconCap: {
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  speedPill: {
    flexDirection: 'row',
    borderRadius: radius.full,
    borderWidth: 2,
    padding: 3,
    gap: 4,
    alignItems: 'center',
  },
  speedBtn: {
    minHeight: touchTarget.min,
    minWidth: touchTarget.min,
    paddingHorizontal: 10,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rhymeTabs: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  rhymeChip: {
    flex: 1,
    minHeight: touchTarget.min,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderBottomWidth: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs + 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lyricCard: {
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    borderWidth: 2.5,
    borderBottomWidth: clay.lipDepth,
    padding: spacing.md,
    gap: spacing.md,
  },
  sceneFrame: {
    width: '100%',
    height: 150,
    borderRadius: radius.lg,
    borderWidth: 2,
    overflow: 'hidden',
  },
  sceneImg: {
    width: '100%',
    height: '100%',
  },
  linesWrap: {
    gap: spacing.sm,
    alignItems: 'center',
  },
  lineRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 4,
  },
  wordPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.sm,
    borderWidth: 1.5,
  },
  knNote: {
    borderRadius: radius.md,
    borderWidth: 1.5,
    padding: spacing.sm,
  },
  dockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  rhythmPad: {
    minHeight: 84,
    borderRadius: radius.xl,
    borderWidth: 2,
    borderBottomWidth: clay.lipDepth,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingHorizontal: spacing.xs,
  },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
});
