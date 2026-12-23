import { Image } from 'expo-image';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  CHARACTER_LIST,
  getCharacterConfig,
  type BuddyAnimState,
  type CharacterId,
} from '@/characters/characterConfig';
import { AppIcon } from '@/components/app-icon';
import { BuddyCanvas } from '@/components/BuddyCanvas';
import { ClayButton } from '@/components/clay-button';
import { RealFriendReveal } from '@/components/RealFriendReveal';
import { normalizeBuddyId } from '@/constants/buddies';
import { STITCH_IMAGES } from '@/constants/stitch-images';
import { useBuddyAnimation } from '@/hooks/useBuddyAnimation';
import { useAppStore } from '@/store/useAppStore';
import { buddyClayColors } from '@/theme/buddyColors';
import { getThemePalette, radius, spacing, touchTarget, typography } from '@/theme/tokens';

const ANIM_STATES: readonly BuddyAnimState[] = [
  'idle',
  'head_pat',
  'belly_tickle',
  'ear_wiggle',
  'eat_treat',
  'dance_spin',
  'tap_react',
  'hint',
  'victory',
  'sleepy_calm',
];

const ANGLE_PRESETS: readonly { label: string; yaw: number }[] = [
  { label: 'Front 0°', yaw: 0 },
  { label: 'Side 90°', yaw: Math.PI / 2 },
  { label: 'Back 180°', yaw: Math.PI },
  { label: '3/4 View', yaw: Math.PI / 4 },
];

/**
 * Dev-only 3D Character Showcase screen (redirects away in production).
 * Previews all 10 sculpted Talking-Tom buddies from every 360° angle with
 * interactive states, auto-cycle, and Calm Focus toggle.
 */
export default function CharacterShowcaseScreen() {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const params = useLocalSearchParams<{ buddy?: string; angle?: string }>();
  const storeCalm = useAppStore((s) => s.calmFocusMode);
  const setCalmFocusMode = useAppStore((s) => s.setCalmFocusMode);

  const initialBuddy: CharacterId = params.buddy ? normalizeBuddyId(params.buddy) : 'jiggy';
  const initialYaw = params.angle !== undefined ? Number(params.angle) || 0 : 0;

  const [manualBuddy, setManualBuddy] = useState<{ forParam: string | undefined; id: CharacterId } | null>(null);
  const selectedId: CharacterId =
    manualBuddy && manualBuddy.forParam === params.buddy ? manualBuddy.id : initialBuddy;
  const setSelectedId = (id: CharacterId) => setManualBuddy({ forParam: params.buddy, id });

  const [autoCycle, setAutoCycle] = useState(false);
  const [cycleIndex, setCycleIndex] = useState(0);
  const [isTouching3D, setIsTouching3D] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [manualYaw, setManualYaw] = useState<{ forParam: string | undefined; yaw: number; seq: number } | null>(null);
  const presetYaw =
    manualYaw && manualYaw.forParam === params.angle ? manualYaw.yaw : initialYaw;
  const presetSeq =
    manualYaw && manualYaw.forParam === params.angle
      ? manualYaw.seq
      : Math.round(initialYaw * 1000) + 1;
  const setPreset = (yaw: number) =>
    setManualYaw((prev) => ({ forParam: params.angle, yaw, seq: (prev?.seq ?? 1) + 1 }));

  const scrollRef = useRef<ComponentRef<typeof ScrollView> | null>(null);
  const theme = getThemePalette(storeCalm);
  const config = getCharacterConfig(selectedId);
  const {
    current: animCurrent,
    play: animPlay,
    playTapReaction: animTap,
    handleAnimationEnd: animOnEnd,
    reset: animReset,
  } = useBuddyAnimation(selectedId, { calmFocus: storeCalm });

  useEffect(() => {
    return () => {
      setIsTouching3D(false);
    };
  }, []);

  useEffect(() => {
    if (!__DEV__ || !autoCycle) return;
    const id = setInterval(() => {
      setCycleIndex((prev) => {
        const nextIdx = (prev + 1) % ANIM_STATES.length;
        animPlay(ANIM_STATES[nextIdx]);
        return nextIdx;
      });
    }, 2400);
    return () => clearInterval(id);
  }, [autoCycle, animPlay]);

  const handleToggleFullscreen = () => {
    setIsTouching3D(false);
    setIsFullscreen((prev) => {
      const next = !prev;
      if (next) {
        scrollRef.current?.scrollTo({ y: 0, animated: false });
      }
      return next;
    });
  };

  if (!__DEV__) {
    return <Redirect href="/(tabs)/map" />;
  }

  const isNight = animCurrent === 'sleepy_calm';
  const fsBg = isNight ? buddyClayColors.stage.napNightTop : buddyClayColors.stage.sunnyTop;
  const fsCanvasHeight = Math.max(400, windowHeight - insets.top - insets.bottom - 100);

  return (
    <ScrollView
      ref={scrollRef}
      scrollEnabled={!isTouching3D && !isFullscreen}
      showsVerticalScrollIndicator={!isFullscreen}
      style={{ flex: 1, backgroundColor: isFullscreen ? fsBg : theme.canvasWarm }}
      contentContainerStyle={
        isFullscreen
          ? [
              styles.fullscreenRoot,
              {
                backgroundColor: fsBg,
                paddingTop: insets.top + spacing.sm,
                paddingBottom: insets.bottom + spacing.md,
              },
            ]
          : [
              styles.content,
              {
                paddingTop: insets.top + spacing.md,
                paddingBottom: insets.bottom + spacing.xl,
              },
            ]
      }
    >
      {isFullscreen ? (
        <View style={styles.fullscreenHeader}>
          <Text
            style={[
              typography.title,
              {
                color: isNight ? buddyClayColors.pureWhite : theme.text,
              },
            ]}
          >
            {config.name} · {animCurrent}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Exit full screen showcase"
            onPress={handleToggleFullscreen}
            style={[
              styles.exitFsBtn,
              { backgroundColor: theme.surface, borderColor: theme.borderSubtle },
            ]}
          >
            <AppIcon name="fullscreenExit" size={20} color={theme.text} />
            <Text style={[typography.labelMd, { color: theme.text }]}>Exit</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.header}>
          <ClayButton
            variant="surface"
            size="sm"
            accessibilityLabel="Back"
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/map'))}
            contentStyle={styles.iconCap}
            style={{ width: 56 }}
          >
            <AppIcon name="back" size={24} color={theme.text} />
          </ClayButton>
          <View style={{ flex: 1 }}>
            <Text style={[typography.title, { color: theme.text }]}>
              3D Studio Showcase
            </Text>
            <Text style={[typography.caption, { color: theme.textMuted }]}>
              {config.name} ({config.species}) · {animCurrent} · Drag to spin 360°
            </Text>
          </View>
        </View>
      )}

      {/* Single persistent BuddyCanvas — never unmounts on fullscreen toggle */}
      <View
        style={
          isFullscreen
            ? styles.fullscreenStageWrap
            : [
                styles.stageCard,
                { backgroundColor: theme.surface, borderColor: theme.borderSubtle },
              ]
        }
      >
        <BuddyCanvas
          characterId={selectedId}
          animation={animCurrent}
          calmFocus={storeCalm}
          napMode={isNight}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          onTap={animTap}
          onZoneTap={(z) => {
            if (z === 'head') animPlay('head_pat');
            else if (z === 'ears') animPlay('ear_wiggle');
            else if (z === 'belly') animPlay('belly_tickle');
            else if (z === 'tail') animPlay('tail_wag');
            else animPlay('foot_hop');
          }}
          onAnimationEnd={animOnEnd}
          presetYaw={presetYaw}
          presetSeq={presetSeq}
          onInteractionChange={setIsTouching3D}
          height={isFullscreen ? fsCanvasHeight : 340}
        />
      </View>

      {!isFullscreen ? (
        <>
          {/* Camera angle preset pills for inspecting 360° back & side sculpting */}
          <View style={styles.angleRow}>
            {ANGLE_PRESETS.map((ap) => (
              <Pressable
                key={ap.label}
                accessibilityRole="button"
                onPress={() => {
                  setPreset(ap.yaw);
                }}
                style={[
                  styles.anglePill,
                  { backgroundColor: theme.surface, borderColor: theme.borderSubtle },
                ]}
              >
                <Text style={[typography.caption, { color: theme.text }]}>{ap.label}</Text>
              </Pressable>
            ))}
          </View>

          {/* All 10 characters visible in a 2×5 grid */}
          <View style={styles.buddyGrid}>
            {CHARACTER_LIST.map((ch) => {
              const active = ch.id === selectedId;
              return (
                <Pressable
                  key={ch.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Preview ${ch.name}`}
                  onPress={() => {
                    animReset();
                    setSelectedId(ch.id);
                    setCycleIndex(0);
                  }}
                  style={[
                    styles.buddyCell,
                    {
                      backgroundColor: active ? theme.primarySoft : theme.surface,
                      borderColor: active ? theme.primaryLip : theme.borderSubtle,
                    },
                  ]}
                >
                  <Image
                    source={STITCH_IMAGES[ch.fallbackStickerKey]}
                    style={styles.thumb}
                    contentFit="cover"
                  />
                  <Text
                    numberOfLines={1}
                    style={[typography.caption, { color: theme.text, fontSize: 11 }]}
                  >
                    {ch.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.controlsGrid}>
            {ANIM_STATES.map((st) => {
              const active = animCurrent === st;
              return (
                <ClayButton
                  key={st}
                  variant={active ? 'success' : 'surface'}
                  size="sm"
                  label={st}
                  onPress={() => {
                    setAutoCycle(false);
                    animPlay(st);
                  }}
                  style={{ minWidth: 108, flexGrow: 1 }}
                />
              );
            })}
          </View>

          <View style={styles.toggleRow}>
            <ClayButton
              variant={autoCycle ? 'sky' : 'surface'}
              size="sm"
              label={autoCycle ? `Auto-Cycle ON (${cycleIndex + 1}/${ANIM_STATES.length})` : 'Auto-Cycle'}
              onPress={() => setAutoCycle((v) => !v)}
              style={{ flex: 1 }}
            />
            <ClayButton
              variant={storeCalm ? 'magic' : 'surface'}
              size="sm"
              label={storeCalm ? 'Calm Focus: ON' : 'Calm Focus: OFF'}
              onPress={() => setCalmFocusMode(!storeCalm)}
              style={{ flex: 1 }}
            />
          </View>

          <RealFriendReveal characterId={selectedId} forceUnlocked />
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconCap: {
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  stageCard: {
    borderRadius: radius.xl,
    borderWidth: 3,
    overflow: 'hidden',
  },
  angleRow: {
    flexDirection: 'row',
    gap: 6,
  },
  anglePill: {
    flex: 1,
    minHeight: 40,
    borderRadius: radius.full,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buddyGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  buddyCell: {
    flexBasis: '18%',
    flexGrow: 1,
    minWidth: 56,
    minHeight: touchTarget.min + 12,
    borderRadius: radius.md,
    borderWidth: 2,
    paddingVertical: 4,
    paddingHorizontal: 2,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  thumb: {
    width: 38,
    height: 38,
    borderRadius: 19,
  },
  controlsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  toggleRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  fullscreenRoot: {
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  fullscreenStageWrap: {
    flex: 1,
    justifyContent: 'center',
  },
  fullscreenHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xs,
  },
  exitFsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: radius.full,
    borderWidth: 2,
  },
});
