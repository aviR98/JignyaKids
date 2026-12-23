import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/app-icon';
import { ClayButton } from '@/components/clay-button';
import { GentleCelebrationOverlay } from '@/components/gentle-celebration-overlay';
import { SpeakerButton } from '@/components/speaker-button';
import { TracingCanvas, type TracingCanvasHandle } from '@/components/tracing-canvas';
import { STITCH_IMAGES } from '@/constants/stitch-images';
import { getMasteryRecords, upsertLessonState, upsertMasteryRecord } from '@/db/sqlite';
import {
  getAgeTraceTolerancePx,
  scoreTraceCoverage,
  TRACING_GLYPHS,
  type TracingPoint,
} from '@/engine/puzzleGenerator';
import {
  computeNextSM2,
  createInitialMastery,
  gradeFromOutcome,
} from '@/engine/srsEngine';
import { stopSpeech } from '@/services/audio';
import {
  EPHEMERAL_CHILD_ID,
  selectActiveProgress,
  useAppStore,
} from '@/store/useAppStore';
import {
  clay,
  getDyslexiaTextStyle,
  getThemePalette,
  radius,
  spacing,
  typography,
} from '@/theme/tokens';

/**
 * Finger-Tracing Studio:
 * - Age-banded accuracy tolerance + anti-scribble precision guard.
 * - Undo + Clear + Next controls with scrollable container for small screens / large fonts.
 * - Real stroke counter badge (1/N) and start-point dot inside canvas.
 * - Only awards stickers & Victory mastery for glyphs actually traced & passed!
 */
export default function TracingStudioScreen() {
  const insets = useSafeAreaInsets();
  const { step } = useLocalSearchParams<{ step?: string }>();
  const trailStep = step ? Number(step) : null;
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const dyslexiaSpacing = useAppStore((s) => s.dyslexiaSpacing);
  const ageBand = useAppStore((s) => s.activeChildAgeBand);
  const activeChildId = useAppStore((s) => s.activeChildId);
  const saveLocalProgress = useAppStore((s) => s.consentFlags.saveLocalProgress);
  const progress = useAppStore(selectActiveProgress);
  const awardSticker = useAppStore((s) => s.awardSticker);
  const recordVictory = useAppStore((s) => s.recordVictory);
  const completeTrailStep = useAppStore((s) => s.completeTrailStep);
  const theme = getThemePalette(calmFocusMode);

  const canvasRef = useRef<TracingCanvasHandle | null>(null);
  const [glyphIdx, setGlyphIdx] = useState(0);
  const [resetSignal, setResetSignal] = useState(0);
  const [coverage, setCoverage] = useState(0);
  const [strokeCount, setStrokeCount] = useState(0);
  const [celebrated, setCelebrated] = useState(false);
  const [showStepOverlay, setShowStepOverlay] = useState(false);
  const [passedGlyphs, setPassedGlyphs] = useState<string[]>([]);
  const [errorText, setErrorText] = useState<string | null>(null);

  const glyph = TRACING_GLYPHS[glyphIdx];
  const tolerancePx = getAgeTraceTolerancePx(ageBand);

  useEffect(() => {
    return () => {
      void stopSpeech();
    };
  }, []);

  const handleStrokeComplete = async (
    points: TracingPoint[],
    width: number,
    height: number,
    currentStrokeCount: number,
  ) => {
    setStrokeCount(currentStrokeCount);
    setErrorText(null);
    const score = scoreTraceCoverage(glyph, points, width, height, tolerancePx);
    setCoverage(score);

    const passed = score >= 0.52;
    if (passed && !celebrated) {
      setCelebrated(true);
      setShowStepOverlay(true);
      awardSticker(`Tracer ${glyph.label}`);
      setPassedGlyphs((prev) =>
        prev.includes(glyph.title) ? prev : [...prev, glyph.title],
      );
    }

    if (
      saveLocalProgress &&
      activeChildId &&
      activeChildId !== EPHEMERAL_CHILD_ID &&
      points.length >= 6
    ) {
      try {
        const all = await getMasteryRecords(activeChildId);
        const existing =
          all.find((r) => r.skillId === glyph.skillId) ??
          createInitialMastery(activeChildId, glyph.skillId, glyph.title, 'tracing');
        const q = gradeFromOutcome({ correct: passed, attempts: passed ? 1 : 2 });
        await upsertMasteryRecord(computeNextSM2(existing, q));
        await upsertLessonState({
          childId: activeChildId,
          lessonId: glyph.skillId,
          status: passed ? 'completed' : 'in_progress',
          bestScore: Math.round(score * 100),
          attempts: 1,
          updatedAt: Date.now(),
        });
      } catch {
        setErrorText('Could not save tracing progress locally, keep drawing!');
      }
    }
  };

  const handleClear = () => {
    void stopSpeech();
    setResetSignal((n) => n + 1);
    setCoverage(0);
    setStrokeCount(0);
    setCelebrated(false);
    setShowStepOverlay(false);
    setErrorText(null);
  };

  const handleUndo = () => {
    void stopSpeech();
    canvasRef.current?.undo();
  };

  const handleNext = () => {
    void stopSpeech();
    if (glyphIdx + 1 >= TRACING_GLYPHS.length) {
      if (passedGlyphs.length === 0) {
        if (router.canGoBack()) router.back();
        else router.replace('/(tabs)/map');
        return;
      }
      const starsEarned = passedGlyphs.length * 12;
      if (trailStep && Number.isFinite(trailStep) && trailStep >= 1) {
        completeTrailStep(trailStep);
      }
      recordVictory({
        starsEarned,
        skills: passedGlyphs,
        title: 'Tracing Studio Complete!',
        domain: 'phonics',
      });
      router.replace('/game/victory');
      return;
    }
    setGlyphIdx((i) => i + 1);
    setResetSignal((n) => n + 1);
    setCoverage(0);
    setStrokeCount(0);
    setCelebrated(false);
    setShowStepOverlay(false);
    setErrorText(null);
  };

  const activeStrokeNum = Math.min(strokeCount + 1, glyph.strokes.length);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.canvasSky }}
      bounces={false}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + spacing.md,
          paddingBottom: insets.bottom + spacing.lg,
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
            void stopSpeech();
            if (router.canGoBack()) router.back();
            else router.replace('/(tabs)/map');
          }}
          contentStyle={styles.iconCap}
          style={{ width: 56 }}
        >
          <AppIcon name="back" size={24} color={theme.text} />
        </ClayButton>

        <View style={{ alignItems: 'center' }}>
          <Text
            style={[
              typography.heading,
              getDyslexiaTextStyle(dyslexiaSpacing, 26),
              { color: theme.text },
            ]}
          >
            {glyph.title}
          </Text>
          <Text style={[typography.caption, { color: theme.primaryTextOnLight }]}>
            {glyphIdx + 1}/{TRACING_GLYPHS.length} · {passedGlyphs.length} Traced
          </Text>
        </View>

        <SpeakerButton
          compact
          text={glyph.spokenPrompt[progress.bilingualLang] ?? glyph.spokenPrompt.en}
        />
      </View>

      {/* Jiggy Crayon Prompt Card */}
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
        <Image
          source={STITCH_IMAGES.jiggyCrayon}
          style={styles.crayonImg}
          contentFit="cover"
        />
        <View style={{ flex: 1 }}>
          <Text
            style={[
              typography.bodyBold,
              getDyslexiaTextStyle(dyslexiaSpacing, 22),
              { color: theme.text, fontSize: 16 },
            ]}
          >
            {celebrated ? `Beautiful ${glyph.label}!` : glyph.phonicsHint}
          </Text>
          <Text style={[typography.caption, { color: theme.textMuted }]}>
            Start at the golden dot · Stay near the dotted path!
          </Text>
        </View>
      </View>

      {errorText ? (
        <View style={[styles.errBox, { backgroundColor: theme.playSoft, borderColor: theme.playLip }]}>
          <Text style={[typography.caption, { color: theme.playTextOnLight }]}>{errorText}</Text>
        </View>
      ) : null}

      {/* 60fps Skia Canvas */}
      <View style={{ position: 'relative' }}>
        <View
          style={[
            styles.stepBadge,
            { backgroundColor: theme.primary, borderColor: theme.primaryLip },
          ]}
        >
          <Text style={[typography.caption, { color: theme.primaryText }]}>
            Stroke {activeStrokeNum}/{glyph.strokes.length}
          </Text>
        </View>
        <TracingCanvas
          key={`${glyph.id}-${resetSignal}`}
          ref={canvasRef}
          glyph={glyph}
          onStrokeComplete={(pts, w, h, count) => {
            void handleStrokeComplete(pts, w, h, count);
          }}
        />
      </View>

      {/* Progress Meter */}
      <View style={styles.meterWrap}>
        <View style={[styles.track, { backgroundColor: theme.surface }]}>
          <View
            style={[
              styles.fill,
              {
                width: `${Math.min(100, Math.round(coverage * 100))}%`,
                backgroundColor: celebrated ? theme.success : theme.magic,
              },
            ]}
          />
        </View>
        <Text style={[typography.labelMd, { color: theme.textMuted, minWidth: 82, textAlign: 'right' }]}>
          {celebrated ? 'Awesome!' : `${Math.round(coverage * 100)}%`}
        </Text>
      </View>

      <View style={styles.actionsRow}>
        <ClayButton
          variant="surface"
          size="sm"
          icon="undo"
          label="Undo"
          disabled={strokeCount === 0}
          onPress={handleUndo}
          style={{ flex: 1 }}
        />
        <ClayButton
          variant="surface"
          size="sm"
          icon="refresh"
          label="Clear"
          onPress={handleClear}
          style={{ flex: 1 }}
        />
        <ClayButton
          variant={celebrated ? 'success' : 'primary'}
          size="sm"
          icon="arrowRight"
          iconPosition="right"
          label={
            glyphIdx + 1 >= TRACING_GLYPHS.length
              ? passedGlyphs.length > 0
                ? 'Finish!'
                : 'Done'
              : celebrated
                ? 'Next!'
                : 'Skip'
          }
          onPress={handleNext}
          style={{ flex: 1.2 }}
        />
      </View>

      <GentleCelebrationOverlay
        visible={showStepOverlay}
        buddyId="pip"
        title={`Great ${glyph.label}!`}
        message={`Pip loved sliding along ${glyph.label} with you!`}
        stickerName={`Tracer ${glyph.label}`}
        wonderStars={3}
        ctaLabel={glyphIdx + 1 >= TRACING_GLYPHS.length ? 'Finish Studio' : 'Next Letter'}
        onContinue={() => {
          setShowStepOverlay(false);
          handleNext();
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconCap: {
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  promptCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 4,
    padding: spacing.sm + 4,
    borderRadius: radius.lg,
    borderWidth: 2,
  },
  crayonImg: {
    width: 60,
    height: 60,
    borderRadius: radius.md,
  },
  errBox: {
    borderRadius: radius.md,
    borderWidth: 1.5,
    padding: spacing.sm,
  },
  stepBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    zIndex: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
    borderWidth: 2,
  },
  meterWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  track: {
    flex: 1,
    height: 16,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radius.full,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
});
