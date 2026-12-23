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
import { JIGSAW_SCENES } from '@/engine/puzzleGenerator';
import { speakPrompt, stopSpeech } from '@/services/audio';
import { EPHEMERAL_CHILD_ID, useAppStore } from '@/store/useAppStore';
import {
  clay,
  getThemePalette,
  motion,
  radius,
  spacing,
  touchTarget,
  typography,
} from '@/theme/tokens';

const SCATTER_ORDER = [2, 0, 3, 1] as const;

function DraggableFlashPiece({
  pieceIdx,
  imageKey,
  onPlace,
  reduced,
}: {
  pieceIdx: number;
  imageKey: 'jiggyTreehouse' | 'jiggyStorybookJungle';
  onPlace: (pieceIdx: number) => void;
  reduced: boolean;
}) {
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const theme = getThemePalette(calmFocusMode);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const active = useSharedValue(0);

  const row = Math.floor(pieceIdx / 2);
  const col = pieceIdx % 2;
  const tile = 78;

  const pan = usePanGesture({
    minDistance: 8,
    maxPointers: 1,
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
        scheduleOnRN(onPlace, pieceIdx);
      }
      tx.set(reduced ? 0 : withSpring(0, motion.claySpring));
      ty.set(reduced ? 0 : withSpring(0, motion.claySpring));
    },
  });

  const animStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: tx.get() },
      { translateY: ty.get() },
      { scale: active.get() ? 1.05 : 1 },
    ],
    zIndex: active.get() ? 20 : 1,
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={animStyle}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Flashcard piece ${pieceIdx + 1}. Tap or drag up to place`}
          onPress={() => onPlace(pieceIdx)}
          style={[
            styles.trayCard,
            {
              width: tile + 12,
              height: tile + 12,
              backgroundColor: theme.surface,
              borderColor: theme.sky,
              boxShadow: calmFocusMode ? undefined : clay.buttonShadow,
            },
          ]}
        >
          <View style={{ width: tile, height: tile, borderRadius: radius.md, overflow: 'hidden' }}>
            <Image
              source={STITCH_IMAGES[imageKey]}
              style={{
                position: 'absolute',
                width: tile * 2,
                height: tile * 2,
                left: -col * tile,
                top: -row * tile,
              }}
              contentFit="cover"
            />
          </View>
          <View style={[styles.cornerNum, { backgroundColor: theme.primary, borderColor: theme.primaryLip }]}>
            <Text style={[typography.caption, { color: theme.primaryText }]}>
              {pieceIdx + 1}
            </Text>
          </View>
        </Pressable>
      </Animated.View>
    </GestureDetector>
  );
}

/**
 * Flow 6 (Stitch 28): Image Flashcard Puzzle.
 * - Target reference image at top + numbered 1-4 drop grid.
 * - Drag-up (Gesture Handler + Reanimated) OR single-tap placement for 2.5-4yo ergonomics.
 */
export default function ImageFlashcardScreen() {
  const insets = useSafeAreaInsets();
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const soundEnabled = useAppStore((s) => s.soundEnabled);
  const gentleVoicePacing = useAppStore((s) => s.gentleVoicePacing);
  const activeChildId = useAppStore((s) => s.activeChildId);
  const saveLocalProgress = useAppStore((s) => s.consentFlags.saveLocalProgress);
  const recordVictory = useAppStore((s) => s.recordVictory);
  const systemReduced = useReducedMotion();
  const theme = getThemePalette(calmFocusMode);

  const [sceneIdx, setSceneIdx] = useState(0);
  const [placed, setPlaced] = useState<number[]>([]);
  const [showCelebration, setShowCelebration] = useState(false);

  const scene = JIGSAW_SCENES[sceneIdx % JIGSAW_SCENES.length];

  useEffect(() => {
    return () => {
      void stopSpeech();
    };
  }, []);

  const handlePlace = async (pieceIdx: number) => {
    if (placed.includes(pieceIdx)) return;
    const next = [...placed, pieceIdx];
    setPlaced(next);
    void speakPrompt(`Card ${pieceIdx + 1} placed!`, {
      soundEnabled,
      gentlePacing: gentleVoicePacing || calmFocusMode,
    });
    if (next.length === 4) {
      if (saveLocalProgress && activeChildId && activeChildId !== EPHEMERAL_CHILD_ID) {
        try {
          await recordCompletedSkill({
            childId: activeChildId,
            skillId: `flashcard-${scene.id}`,
            skillLabel: `Flashcard: ${scene.title}`,
            domain: 'flashcard',
          });
        } catch {
          // Non-blocking save.
        }
      }
      recordVictory({
        starsEarned: 25,
        skills: [`Assembled ${scene.title}`],
        title: 'Picture Assembled!',
        domain: 'logic',
      });
      setShowCelebration(true);
    }
  };

  const slotSize = 96;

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

        <Text style={[typography.heading, { color: theme.text, flex: 1, textAlign: 'center' }]}>
          Flashcard Puzzle ({placed.length}/4)
        </Text>

        <SpeakerButton compact text="Drag up or tap each flashcard onto its matching spot!" />
      </View>

      {/* Target Completed Reference Image */}
      <View style={[styles.targetCard, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
        <Image
          source={STITCH_IMAGES[scene.imageKey]}
          style={styles.targetThumb}
          contentFit="cover"
        />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[typography.caption, { color: theme.primaryTextOnLight }]}>TARGET PICTURE</Text>
          <Text style={[typography.heading, { color: theme.text }]}>{scene.title}</Text>
          <Text style={[typography.caption, { color: theme.textMuted }]}>
            Drag up or tap each flashcard to rebuild it!
          </Text>
        </View>
      </View>

      {/* Numbered 1-4 Drop Grid */}
      <View
        style={[
          styles.dropBoard,
          {
            backgroundColor: theme.canvasSky,
            borderColor: theme.sky,
            boxShadow: calmFocusMode ? undefined : clay.cardShadow,
          },
        ]}
      >
        {[0, 1].map((row) => (
          <View key={`r-${row}`} style={{ flexDirection: 'row', gap: 8 }}>
            {[0, 1].map((col) => {
              const idx = row * 2 + col;
              const isPlaced = placed.includes(idx);
              return (
                <View
                  key={`s-${idx}`}
                  style={[
                    styles.dropSlot,
                    {
                      width: slotSize,
                      height: slotSize,
                      backgroundColor: isPlaced ? theme.successSoft : theme.surface,
                      borderColor: isPlaced ? theme.success : theme.sky,
                      borderStyle: isPlaced ? 'solid' : 'dashed',
                    },
                  ]}
                >
                  {isPlaced ? (
                    <Image
                      source={STITCH_IMAGES[scene.imageKey]}
                      style={{
                        position: 'absolute',
                        width: slotSize * 2,
                        height: slotSize * 2,
                        left: -col * slotSize,
                        top: -row * slotSize,
                      }}
                      contentFit="cover"
                    />
                  ) : (
                    <Text style={[typography.display, { color: theme.textMuted }]}>{idx + 1}</Text>
                  )}
                </View>
              );
            })}
          </View>
        ))}
      </View>

      {/* Scattered Flashcards (Drag or Tap) */}
      <Text style={[typography.labelMd, { color: theme.text }]}>
        Scattered Flashcards · Drag or Tap
      </Text>
      <View style={styles.trayRow}>
        {SCATTER_ORDER.filter((idx) => !placed.includes(idx)).map((pieceIdx) => (
          <DraggableFlashPiece
            key={`${scene.id}-${pieceIdx}`}
            pieceIdx={pieceIdx}
            imageKey={scene.imageKey}
            onPlace={(p) => void handlePlace(p)}
            reduced={calmFocusMode || systemReduced}
          />
        ))}
      </View>

      <BuddyHintBubble
        buddyId="jiggy"
        message="Drag a card up toward the picture — or just tap it!"
      />

      <GentleCelebrationOverlay
        visible={showCelebration}
        buddyId="jiggy"
        title="Awesome Picture!"
        message={`You assembled ${scene.title} and earned 25 stars!`}
        starsEarned={25}
        wonderStars={3}
        ctaLabel="Next Flashcard"
        onContinue={() => {
          setShowCelebration(false);
          setPlaced([]);
          setSceneIdx((i) => i + 1);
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
  targetCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: radius.xl,
    borderWidth: 2,
    padding: spacing.sm + 4,
  },
  targetThumb: {
    width: 72,
    height: 72,
    borderRadius: radius.md,
  },
  dropBoard: {
    alignSelf: 'center',
    padding: spacing.sm + 4,
    borderRadius: radius.xl,
    borderWidth: 2.5,
    gap: 8,
  },
  dropSlot: {
    borderRadius: radius.md,
    borderWidth: 2.5,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  trayRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.md,
    minHeight: 110,
  },
  trayCard: {
    borderRadius: radius.lg,
    borderWidth: 2.5,
    borderBottomWidth: clay.lipDepth,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  cornerNum: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
