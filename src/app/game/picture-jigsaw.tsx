import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/app-icon';
import { BuddyHintBubble } from '@/components/buddy-hint-bubble';
import { ClayButton } from '@/components/clay-button';
import { GentleCelebrationOverlay } from '@/components/gentle-celebration-overlay';
import { SpeakerButton } from '@/components/speaker-button';
import { getBuddySpec } from '@/constants/buddies';
import { STITCH_IMAGES } from '@/constants/stitch-images';
import { recordCompletedSkill } from '@/db/sqlite';
import { JIGSAW_SCENES, SHADOW_MATCH_ITEMS } from '@/engine/puzzleGenerator';
import { speakPrompt, stopSpeech } from '@/services/audio';
import { EPHEMERAL_CHILD_ID, useAppStore } from '@/store/useAppStore';
import {
  clay,
  getThemePalette,
  radius,
  spacing,
  touchTarget,
  typography,
} from '@/theme/tokens';

type JigsawMode = 2 | 3 | 4 | 'shadows';

function shuffleIndices(n: number): number[] {
  const arr = Array.from({ length: n }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Flow 6 (Stitch 27): Picture Jigsaw (2x2, 3x3, 4x4) & Buddy Shadow Match.
 * - Pure-native sliced image tiles using clipped absolute offset (zero WebView).
 * - Guarantees >= 56px tile targets even on 4x4 grid at 390px viewport width.
 */
export default function PictureJigsawScreen() {
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const soundEnabled = useAppStore((s) => s.soundEnabled);
  const gentleVoicePacing = useAppStore((s) => s.gentleVoicePacing);
  const activeChildId = useAppStore((s) => s.activeChildId);
  const saveLocalProgress = useAppStore((s) => s.consentFlags.saveLocalProgress);
  const recordVictory = useAppStore((s) => s.recordVictory);
  const theme = getThemePalette(calmFocusMode);

  const [mode, setMode] = useState<JigsawMode>(2);
  const [sceneIdx, setSceneIdx] = useState(0);
  const [placed, setPlaced] = useState<number[]>([]);
  const [selectedPiece, setSelectedPiece] = useState<number | null>(null);
  const [shadowMatched, setShadowMatched] = useState<string[]>([]);
  const [shadowPick, setShadowPick] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);

  const scene = JIGSAW_SCENES[sceneIdx % JIGSAW_SCENES.length];
  const gridN = mode === 'shadows' ? 2 : mode;
  const totalTiles = gridN * gridN;
  const shuffledTray = useMemo(
    () => shuffleIndices(totalTiles),
    [totalTiles],
  );

  // Inner width at 390px with 16px horizontal padding = 358px.
  // For 4x4: (358 - 3*4 - 8) / 4 = 84px per tile (well above 56px!).
  const boardPx = Math.min(358, screenWidth - spacing.md * 2);
  const gapPx = 4;
  const tilePx = Math.max(58, Math.floor((boardPx - gapPx * (gridN - 1) - 12) / gridN));
  const fullImgPx = tilePx * gridN;

  useEffect(() => {
    return () => {
      void stopSpeech();
    };
  }, []);

  const resetBoard = (nextMode: JigsawMode, nextSceneIdx: number) => {
    setMode(nextMode);
    setSceneIdx(nextSceneIdx);
    setPlaced([]);
    setSelectedPiece(null);
    setShadowMatched([]);
    setShadowPick(null);
    setFeedback(null);
    setShowCelebration(false);
  };

  const completeActivity = async (skillId: string, label: string) => {
    if (saveLocalProgress && activeChildId && activeChildId !== EPHEMERAL_CHILD_ID) {
      try {
        await recordCompletedSkill({
          childId: activeChildId,
          skillId,
          skillLabel: label,
          domain: 'jigsaw',
        });
      } catch {
        // Non-blocking save.
      }
    }
    recordVictory({
      starsEarned: mode === 4 ? 45 : 30,
      skills: [label],
      title: 'Puzzle Complete!',
      domain: 'logic',
    });
    setShowCelebration(true);
  };

  const handleTapTrayPiece = (pieceIdx: number) => {
    if (placed.includes(pieceIdx)) return;
    // Kid-friendly direct snap when tapping the selected slot OR picking a piece to place.
    const nextExpected = placed.length;
    if (pieceIdx === nextExpected) {
      const nextPlaced = [...placed, pieceIdx];
      setPlaced(nextPlaced);
      setSelectedPiece(null);
      setFeedback(`Snapped piece #${pieceIdx + 1}!`);
      if (nextPlaced.length === totalTiles) {
        void completeActivity(`${scene.skillId}-${gridN}x${gridN}`, `${scene.title} ${gridN}×${gridN} Jigsaw`);
      }
    } else {
      setSelectedPiece(pieceIdx);
      setFeedback(`Nice piece! Tap spot #${pieceIdx + 1} on the board!`);
    }
  };

  const handleTapBoardSlot = (slotIdx: number) => {
    if (placed.includes(slotIdx)) return;
    if (selectedPiece === slotIdx) {
      const nextPlaced = [...placed, slotIdx];
      setPlaced(nextPlaced);
      setSelectedPiece(null);
      setFeedback(`Yay! Spot #${slotIdx + 1} snapped in!`);
      if (nextPlaced.length === totalTiles) {
        void completeActivity(`${scene.skillId}-${gridN}x${gridN}`, `${scene.title} ${gridN}×${gridN} Jigsaw`);
      }
    } else {
      setFeedback(`Find piece #${slotIdx + 1} below and tap it!`);
    }
  };

  const handleShadowBuddyTap = (buddyId: string) => {
    if (shadowMatched.includes(buddyId)) return;
    setShadowPick(buddyId);
    setFeedback(`Tap the matching shadow clue for ${getBuddySpec(buddyId).name}!`);
  };

  const handleShadowSlotTap = (targetId: string) => {
    if (shadowMatched.includes(targetId)) return;
    if (shadowPick === targetId) {
      const next = [...shadowMatched, targetId];
      setShadowMatched(next);
      setShadowPick(null);
      setFeedback(`Matched ${getBuddySpec(targetId).name}!`);
      void speakPrompt(`Great match! That is ${getBuddySpec(targetId).name}!`, {
        soundEnabled,
        gentlePacing: gentleVoicePacing || calmFocusMode,
      });
      if (next.length === SHADOW_MATCH_ITEMS.length) {
        void completeActivity('jigsaw-shadow-match', 'Buddy Shadow Match');
      }
    } else {
      setFeedback('Pick a buddy below first, then tap their shadow clue!');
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

        <Text style={[typography.heading, { color: theme.text, flex: 1, textAlign: 'center' }]}>
          {mode === 'shadows' ? 'Shadow Match' : `${scene.title} (${mode}×${mode})`}
        </Text>

        <SpeakerButton
          compact
          text={
            mode === 'shadows'
              ? 'Tap a buddy below, then tap their matching shadow clue!'
              : `Build the ${scene.title} picture! Tap pieces to snap them into numbered spots.`
          }
        />
      </View>

      {/* Mode Pills: 2×2 | 3×3 | 4×4 | Shadows (>= 56px tall) */}
      <View style={styles.modeRow}>
        {([
          { id: 2 as JigsawMode, label: '2×2' },
          { id: 3 as JigsawMode, label: '3×3' },
          { id: 4 as JigsawMode, label: '4×4' },
          { id: 'shadows' as JigsawMode, label: 'Shadows' },
        ]).map((m) => {
          const active = mode === m.id;
          return (
            <Pressable
              key={String(m.id)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => resetBoard(m.id, sceneIdx)}
              style={[
                styles.modePill,
                {
                  backgroundColor: active ? theme.primary : theme.surface,
                  borderColor: active ? theme.primaryLip : theme.borderSubtle,
                  borderBottomWidth: active ? 5 : 3,
                },
              ]}
            >
              <Text style={[typography.labelMd, { color: active ? theme.primaryText : theme.text }]}>
                {m.label}
              </Text>
            </Pressable>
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

      {mode === 'shadows' ? (
        /* Buddy Silhouette Shadow Match */
        <View style={{ gap: spacing.lg }}>
          <View style={styles.shadowGrid}>
            {SHADOW_MATCH_ITEMS.map((item) => {
              const matched = shadowMatched.includes(item.id);
              const buddy = getBuddySpec(item.id);
              return (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Shadow slot: ${item.label}. ${item.shapeClue}`}
                  onPress={() => handleShadowSlotTap(item.id)}
                  style={[
                    styles.shadowSlot,
                    {
                      backgroundColor: matched ? theme.successSoft : theme.surface,
                      borderColor: matched ? theme.success : theme.text,
                      borderStyle: matched ? 'solid' : 'dashed',
                    },
                  ]}
                >
                  {matched ? (
                    <Image
                      source={STITCH_IMAGES[buddy.stickerKey]}
                      style={styles.shadowImg}
                      contentFit="cover"
                    />
                  ) : (
                    <View style={[styles.silhouetteDisk, { backgroundColor: theme.text }]}>
                      <AppIcon name={item.icon} size={34} color={theme.surface} />
                    </View>
                  )}
                  <Text style={[typography.labelMd, { color: theme.text, textAlign: 'center' }]}>
                    {matched ? item.label : item.shapeClue}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={[typography.labelMd, { color: theme.text }]}>Pick a Buddy</Text>
          <View style={styles.shadowGrid}>
            {SHADOW_MATCH_ITEMS.map((item) => {
              const matched = shadowMatched.includes(item.id);
              const selected = shadowPick === item.id;
              const buddy = getBuddySpec(item.id);
              return (
                <Pressable
                  key={`pick-${item.id}`}
                  disabled={matched}
                  accessibilityRole="button"
                  accessibilityLabel={buddy.name}
                  onPress={() => handleShadowBuddyTap(item.id)}
                  style={[
                    styles.shadowBuddyBtn,
                    {
                      opacity: matched ? 0.45 : 1,
                      backgroundColor: selected ? theme.primarySoft : theme.surface,
                      borderColor: selected ? theme.primaryLip : theme.borderSubtle,
                    },
                  ]}
                >
                  <Image
                    source={STITCH_IMAGES[buddy.stickerKey]}
                    style={styles.shadowImg}
                    contentFit="cover"
                  />
                  <Text style={[typography.labelMd, { color: theme.text }]}>{buddy.name}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : (
        /* Sliced Picture Jigsaw Board + Tray */
        <View style={{ alignItems: 'center', gap: spacing.md }}>
          <View
            style={[
              styles.boardCard,
              {
                backgroundColor: theme.surface,
                borderColor: theme.borderSubtle,
                gap: gapPx,
                boxShadow: calmFocusMode ? undefined : clay.cardShadow,
              },
            ]}
          >
            {Array.from({ length: gridN }, (_, r) => (
              <View key={`row-${r}`} style={{ flexDirection: 'row', gap: gapPx }}>
                {Array.from({ length: gridN }, (_, c) => {
                  const idx = r * gridN + c;
                  const isPlaced = placed.includes(idx);
                  const isTargeted = selectedPiece === idx;
                  return (
                    <Pressable
                      key={`cell-${idx}`}
                      accessibilityRole="button"
                      accessibilityLabel={`Board slot ${idx + 1}${isPlaced ? ', filled' : ', empty'}`}
                      onPress={() => handleTapBoardSlot(idx)}
                      style={[
                        styles.boardCell,
                        {
                          width: tilePx,
                          height: tilePx,
                          backgroundColor: isTargeted ? theme.primarySoft : theme.canvasSky,
                          borderColor: isPlaced
                            ? theme.success
                            : isTargeted
                              ? theme.primaryLip
                              : theme.borderSubtle,
                          borderStyle: isPlaced ? 'solid' : 'dashed',
                        },
                      ]}
                    >
                      {isPlaced ? (
                        <Image
                          source={STITCH_IMAGES[scene.imageKey]}
                          style={{
                            position: 'absolute',
                            width: fullImgPx,
                            height: fullImgPx,
                            left: -c * tilePx,
                            top: -r * tilePx,
                          }}
                          contentFit="cover"
                        />
                      ) : (
                        <Text style={[typography.labelMd, { color: theme.textMuted }]}>
                          {idx + 1}
                        </Text>
                      )}
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>

          <Text style={[typography.labelMd, { color: theme.text, alignSelf: 'flex-start' }]}>
            Missing Pieces ({placed.length} / {totalTiles})
          </Text>

          <View style={styles.trayWrap}>
            {shuffledTray
              .filter((pieceIdx) => !placed.includes(pieceIdx))
              .map((pieceIdx) => {
                const r = Math.floor(pieceIdx / gridN);
                const c = pieceIdx % gridN;
                const trayTile = 64;
                const selected = selectedPiece === pieceIdx;
                return (
                  <Pressable
                    key={`tray-${pieceIdx}`}
                    accessibilityRole="button"
                    accessibilityLabel={`Puzzle piece ${pieceIdx + 1}`}
                    onPress={() => handleTapTrayPiece(pieceIdx)}
                    style={[
                      styles.trayTile,
                      {
                        width: trayTile,
                        height: trayTile,
                        borderColor: selected ? theme.primaryLip : theme.borderSubtle,
                        borderWidth: selected ? 3.5 : 2,
                      },
                    ]}
                  >
                    <Image
                      source={STITCH_IMAGES[scene.imageKey]}
                      style={{
                        position: 'absolute',
                        width: trayTile * gridN,
                        height: trayTile * gridN,
                        left: -c * trayTile,
                        top: -r * trayTile,
                      }}
                      contentFit="cover"
                    />
                    <View style={[styles.pieceNumTag, { backgroundColor: theme.surface }]}>
                      <Text style={[typography.caption, { color: theme.text }]}>
                        {pieceIdx + 1}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
          </View>
        </View>
      )}

      <BuddyHintBubble
        buddyId="barnaby"
        message={
          mode === 'shadows'
            ? 'Match each friend with their shape clue!'
            : 'Tap piece #1 first, or pick any piece and tap its matching number!'
        }
      />

      <GentleCelebrationOverlay
        visible={showCelebration}
        buddyId="barnaby"
        title="Puzzle Complete!"
        message="Every piece snapped right into place!"
        starsEarned={mode === 4 ? 45 : 30}
        wonderStars={3}
        ctaLabel="Next Visual Puzzle"
        onContinue={() => resetBoard(mode, sceneIdx + 1)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.md,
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
  modeRow: {
    flexDirection: 'row',
    gap: 6,
  },
  modePill: {
    flex: 1,
    minHeight: touchTarget.min,
    borderRadius: radius.md,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  feedbackBox: {
    borderRadius: radius.md,
    borderWidth: 1.5,
    padding: spacing.sm,
  },
  boardCard: {
    padding: 6,
    borderRadius: radius.lg,
    borderWidth: 2.5,
  },
  boardCell: {
    borderRadius: radius.sm,
    borderWidth: 2,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  trayWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    justifyContent: 'center',
    width: '100%',
  },
  trayTile: {
    borderRadius: radius.md,
    overflow: 'hidden',
    position: 'relative',
  },
  pieceNumTag: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    paddingHorizontal: 5,
    borderRadius: radius.full,
  },
  shadowGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  shadowSlot: {
    flex: 1,
    minHeight: 148,
    borderRadius: radius.xl,
    borderWidth: 2.5,
    padding: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  silhouetteDisk: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shadowImg: {
    width: 68,
    height: 68,
    borderRadius: radius.md,
  },
  shadowBuddyBtn: {
    flex: 1,
    minHeight: 112,
    borderRadius: radius.xl,
    borderWidth: 2.5,
    borderBottomWidth: 5,
    padding: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
});
