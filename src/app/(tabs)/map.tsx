import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ListRenderItem,
} from 'react-native';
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
import { AvatarBadge } from '@/components/avatar-badge';
import { ClayButton } from '@/components/clay-button';
import { ConfettiBurst } from '@/components/confetti-burst';
import { ParentalGate } from '@/components/parental-gate';
import { SpeakerButton } from '@/components/speaker-button';
import { STITCH_IMAGES } from '@/constants/stitch-images';
import { getMasteryRecords } from '@/db/sqlite';
import { selectDueSkills } from '@/engine/srsEngine';
import {
  buildTrailSteps,
  getNextSafeZoneStep,
  getSafeZoneInfo,
  getStepCurveOffset,
  getStepDomain,
  type WorldThemeId,
} from '@/engine/worldTrail';
import { getKidsAdStatus } from '@/services/ads';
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
import { WORLD_THEMES, getWorldTheme } from '@/theme/worldThemes';

const ROW_HEIGHT = 112;
const CURVE_AMPLITUDE = 84;

/**
 * Infinite Windowed Winding Step Map:
 * - Virtualized FlatList (fixed getItemLayout) winding S-curve trail 1, 2, 3...
 * - Safe Zone reward settlements every 10th step (1..100), expanding to 15 (101..250) and 25 (251+)
 * - Switchable Cowboy Canyon / Whispering Forest themes persisted in MMKV (soundscape muted in Calm Mode)
 * - Jiggy hops forward on currentStep when returning from a cleared puzzle
 * - Parent-only settings (Dashboard & Bilingual Switcher) stay behind ParentalGate
 */
export default function AdventureWorldMapScreen() {
  const insets = useSafeAreaInsets();
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const dyslexiaSpacing = useAppStore((s) => s.dyslexiaSpacing);
  const soundEnabled = useAppStore((s) => s.soundEnabled);
  const activeChildId = useAppStore((s) => s.activeChildId);
  const activeChildAvatar = useAppStore((s) => s.activeChildAvatar);
  const activeChildNickname = useAppStore((s) => s.activeChildNickname);
  const selectedWorldTheme = useAppStore((s) => s.selectedWorldTheme);
  const setSelectedWorldTheme = useAppStore((s) => s.setSelectedWorldTheme);
  const claimSafeZone = useAppStore((s) => s.claimSafeZone);
  const saveLocalProgress = useAppStore((s) => s.consentFlags.saveLocalProgress);
  const progress = useAppStore(selectActiveProgress);
  const systemReduced = useReducedMotion();
  const theme = getThemePalette(calmFocusMode);
  const world = getWorldTheme(selectedWorldTheme);
  const adsSupported = getKidsAdStatus().supported;

  const [dueCount, setDueCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);
  const [gateOpen, setGateOpen] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [confettiStep, setConfettiStep] = useState<number | null>(null);

  const listRef = useRef<FlatList<number>>(null);
  const bannerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hopY = useSharedValue(0);

  const currentStep = progress.currentStep ?? 1;
  const completedSteps = progress.completedSteps ?? [];
  const claimedSafeZones = progress.claimedSafeZones ?? [];

  const trailSteps = useMemo(
    () => buildTrailSteps(currentStep, 30, 120),
    [currentStep],
  );

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        if (
          !saveLocalProgress ||
          !activeChildId ||
          activeChildId === EPHEMERAL_CHILD_ID
        ) {
          if (alive) {
            setDueCount(0);
            setDbError(null);
          }
          return;
        }
        setLoading(true);
        setDbError(null);
        try {
          const records = await getMasteryRecords(activeChildId);
          if (!alive) return;
          setDueCount(selectDueSkills(records).length);
        } catch {
          if (alive) setDbError('Could not load saved review queue right now.');
        } finally {
          if (alive) setLoading(false);
        }
      })();
      return () => {
        alive = false;
        void stopSpeech();
      };
    }, [activeChildId, saveLocalProgress]),
  );

  // Animate Jiggy hopping gently whenever the child advances to a new step.
  useEffect(() => {
    if (calmFocusMode || systemReduced) {
      cancelAnimation(hopY);
      hopY.set(0);
      return;
    }
    hopY.set(
      withSequence(
        withTiming(-16, { duration: 160 }),
        withSpring(0, { duration: 320, dampingRatio: 0.62 }),
      ),
    );
    return () => cancelAnimation(hopY);
  }, [progress.currentStep, calmFocusMode, systemReduced, hopY]);

  useEffect(() => {
    return () => {
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    };
  }, []);

  const hopStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: hopY.get() }],
  }));

  const showBanner = (msg: string) => {
    if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    setBanner(msg);
    bannerTimerRef.current = setTimeout(() => {
      setBanner(null);
      setConfettiStep(null);
    }, 2800);
  };

  const handleSwitchWorld = (next: WorldThemeId) => {
    if (next === selectedWorldTheme) return;
    setSelectedWorldTheme(next);
    if (!calmFocusMode && soundEnabled) {
      void speakPrompt(WORLD_THEMES[next].soundCue, {
        language: 'en',
        soundEnabled: true,
        gentlePacing: false,
      });
    }
  };

  const handlePressStep = (step: number) => {
    if (step > currentStep) {
      showBanner(`Finish Step ${currentStep} first to unlock Step ${step}!`);
      return;
    }
    const domain = getStepDomain(step, progress.superpowerFocus);
    if (domain === 'tracing') {
      router.push(`/game/tracing?step=${step}`);
    } else {
      router.push(`/game/sort-match?mode=${domain}&step=${step}`);
    }
  };

  const handleClaimSafeZone = (step: number) => {
    const info = getSafeZoneInfo(step, selectedWorldTheme);
    if (!info) return;
    const ok = claimSafeZone(step, info.rewardStars, info.stickerName);
    if (ok) {
      setConfettiStep(step);
      showBanner(`${info.title} Unlocked! +${info.rewardStars} ★ & ${info.stickerName}!`);
    } else if (step > currentStep) {
      showBanner(`Reach Step ${step} to open ${info.title}!`);
    } else {
      showBanner(`${info.title} reward already claimed!`);
    }
  };

  const nextSafe = getNextSafeZoneStep(currentStep);
  const questsDoneCount = (['math-jungle', 'feed-berry', 'memory-boost'] as const).filter(
    (k) => progress.questDone[k],
  ).length;

  const renderStep: ListRenderItem<number> = ({ item: step }) => {
    const completed = completedSteps.includes(step);
    const isCurrent = step === currentStep;
    const locked = step > currentStep;
    const safeInfo = getSafeZoneInfo(step, selectedWorldTheme);
    const offsetX = Math.round(getStepCurveOffset(step) * CURVE_AMPLITUDE);
    const domain = getStepDomain(step, progress.superpowerFocus);
    const claimed = claimedSafeZones.includes(step);

    if (safeInfo) {
      return (
        <View style={styles.stepRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${safeInfo.title}, step ${step}. ${claimed ? 'Reward claimed' : locked ? 'Reach to unlock' : `Tap to claim ${safeInfo.rewardStars} stars`}`}
            onPress={() => handleClaimSafeZone(step)}
            style={[
              styles.safeZoneCard,
              {
                backgroundColor: claimed ? theme.successSoft : world.safeZoneBg,
                borderColor: claimed ? theme.success : world.safeZoneBorder,
                boxShadow: calmFocusMode ? undefined : clay.cardShadow,
              },
            ]}
          >
            <ConfettiBurst active={confettiStep === step} />
            <View
              style={[
                styles.safeIcon,
                { backgroundColor: claimed ? theme.successLip : world.heroBg },
              ]}
            >
              <AppIcon
                name={claimed ? 'verified' : safeInfo.tier === 'town' ? 'trophy' : 'egg'}
                size={24}
                color="#FFFFFF"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[typography.labelMd, { color: claimed ? theme.successSoftText : world.safeZoneText }]}>
                Step {step} · {safeInfo.title}
              </Text>
              <Text style={[typography.caption, { color: theme.textMuted }]}>
                {claimed
                  ? `Claimed · ${safeInfo.stickerName}`
                  : locked
                    ? `100% Earned Chest (+${safeInfo.rewardStars}★)`
                    : `Tap to open! +${safeInfo.rewardStars}★`}
              </Text>
            </View>
            {isCurrent ? (
              <Animated.View style={[styles.inlineFox, hopStyle]}>
                <Image
                  source={STITCH_IMAGES.jiggyHappy}
                  style={{ width: '100%', height: '100%' }}
                  contentFit="cover"
                />
              </Animated.View>
            ) : null}
          </Pressable>
        </View>
      );
    }

    const domainLabel =
      domain === 'math'
        ? 'Math'
        : domain === 'phonics'
          ? 'English'
          : domain === 'tracing'
            ? 'Trace'
            : domain === 'colors'
              ? 'Colors'
              : domain === 'shapes'
                ? 'Shapes'
                : 'Count';

    return (
      <View style={styles.stepRow}>
        {/* Winding trail connector dot behind node */}
        <View
          style={[
            styles.trailConnector,
            {
              backgroundColor: completed ? world.trailLine : theme.borderSubtle,
              transform: [{ translateX: offsetX * 0.5 }],
            },
          ]}
        />

        <View style={[styles.nodeCluster, { transform: [{ translateX: offsetX }] }]}>
          {isCurrent ? (
            <Animated.View style={[styles.currentFoxBadge, hopStyle]}>
              <Image
                source={STITCH_IMAGES.jiggyHappy}
                style={{ width: '100%', height: '100%' }}
                contentFit="cover"
              />
            </Animated.View>
          ) : null}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Step ${step}, ${domainLabel}${completed ? ', completed' : locked ? ', locked' : ', current step'}`}
            onPress={() => handlePressStep(step)}
            style={[
              styles.stepNode,
              {
                backgroundColor: completed
                  ? world.nodeCompleted
                  : isCurrent
                    ? world.nodeCurrent
                    : theme.surface,
                borderColor: completed
                  ? world.nodeCompletedLip
                  : isCurrent
                    ? world.nodeCurrentLip
                    : theme.borderSubtle,
                opacity: locked ? 0.68 : 1,
                boxShadow: calmFocusMode || locked ? undefined : clay.buttonShadow,
              },
            ]}
          >
            <Text
              style={[
                styles.stepNum,
                { color: locked ? theme.textMuted : '#1E293B' },
              ]}
            >
              {step}
            </Text>
            <View style={styles.stepTag}>
              <AppIcon
                name={completed ? 'check' : locked ? 'lock' : 'play'}
                size={12}
                color={locked ? theme.textMuted : '#1E293B'}
              />
              <Text style={[styles.stepDomainTxt, { color: locked ? theme.textMuted : '#1E293B' }]}>
                {domainLabel}
              </Text>
            </View>
          </Pressable>
        </View>
      </View>
    );
  };

  const ListHeader = (
    <View style={styles.headerBlock}>
      {loading ? (
        <View style={styles.statusRow}>
          <ActivityIndicator size="small" color={theme.sky} />
          <Text style={[typography.caption, { color: theme.textMuted }]}>
            Updating your map...
          </Text>
        </View>
      ) : null}

      {dbError ? (
        <View style={[styles.errorBanner, { backgroundColor: theme.playSoft, borderColor: theme.playLip }]}>
          <Text style={[typography.caption, { color: theme.playTextOnLight }]}>{dbError}</Text>
        </View>
      ) : null}

      {banner ? (
        <View style={[styles.bannerBox, { backgroundColor: theme.primarySoft, borderColor: theme.primaryLip }]}>
          <Text style={[typography.labelMd, { color: theme.primaryText, textAlign: 'center' }]}>
            {banner}
          </Text>
        </View>
      ) : null}

      {/* World Theme Banner & Switcher */}
      <View
        style={[
          styles.worldBanner,
          { backgroundColor: world.heroBg, borderColor: world.heroLip },
        ]}
      >
        <View style={styles.worldBannerTop}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[typography.caption, { color: '#FEF3C7' }]}>
              {world.propsLabel}
            </Text>
            <Text
              style={[
                typography.title,
                getDyslexiaTextStyle(dyslexiaSpacing, 32),
                { color: world.heroText },
              ]}
            >
              {world.label}
            </Text>
            <Text style={[typography.caption, { color: '#FFFFFF', opacity: 0.92 }]}>
              Step {currentStep} · Next Safe Zone: Step {nextSafe}
            </Text>
          </View>
          <View style={styles.worldIconPill}>
            <AppIcon name={world.accentIcon} size={28} color={world.heroText} />
          </View>
        </View>

        <View style={styles.themeSwitchRow}>
          {(['cowboy', 'forest'] as const).map((id) => {
            const active = selectedWorldTheme === id;
            const spec = WORLD_THEMES[id];
            return (
              <Pressable
                key={id}
                accessibilityRole="radio"
                accessibilityState={{ checked: active }}
                onPress={() => handleSwitchWorld(id)}
                style={[
                  styles.themeChip,
                  {
                    backgroundColor: active ? '#FFD000' : 'rgba(255,255,255,0.2)',
                    borderColor: active ? '#E09F00' : 'rgba(255,255,255,0.45)',
                  },
                ]}
              >
                <AppIcon
                  name={spec.accentIcon}
                  size={15}
                  color={active ? '#1E293B' : '#FFFFFF'}
                />
                <Text style={[typography.caption, { color: active ? '#1E293B' : '#FFFFFF' }]}>
                  {id === 'cowboy' ? 'Cowboy' : 'Forest'}
                </Text>
              </Pressable>
            );
          })}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Jump to current step"
            onPress={() => {
              listRef.current?.scrollToIndex({
                index: Math.max(0, currentStep - 2),
                animated: !calmFocusMode && !systemReduced,
              });
            }}
            style={styles.jumpBtn}
          >
            <Text style={[typography.caption, { color: '#FFFFFF' }]}>Jump ↓</Text>
          </Pressable>
        </View>
      </View>

      {/* Pinned Memory Boost Card */}
      <View
        style={[
          styles.boostCard,
          { backgroundColor: theme.magic, borderColor: theme.magicLip },
        ]}
      >
        <View style={styles.boostRow}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[typography.caption, { color: '#FEF08A' }]}>
              {dueCount > 0 ? `${dueCount} Due · Spaced Review` : '2-Min Warm-Up · +60★'}
            </Text>
            <Text style={[typography.heading, { color: theme.magicText }]}>
              Memory Boost
            </Text>
          </View>
          <SpeakerButton
            compact
            text="Two minute Memory Boost! Tap Play to review tricky spots with Jiggy."
          />
          <ClayButton
            variant="primary"
            size="sm"
            icon="play"
            label="Play"
            onPress={() => router.push('/game/sort-match?mode=boost')}
          />
        </View>
      </View>

      {/* Quick Activity Strip (Bilingual stays tucked inside Parent Zone!) */}
      <View style={styles.quickRow}>
        <ClayButton
          variant="sky"
          size="sm"
          icon="brush"
          label="Trace"
          onPress={() => router.push('/game/tracing')}
          style={{ flex: 1 }}
        />
        <ClayButton
          variant="surface"
          size="sm"
          icon="book"
          label="Story"
          onPress={() => router.push('/game/storybook')}
          style={{ flex: 1 }}
        />
        <ClayButton
          variant="play"
          size="sm"
          icon="family"
          label="Co-Play"
          onPress={() => router.push('/game/co-play')}
          style={{ flex: 1 }}
        />
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={() => router.navigate('/(tabs)/quests')}
        style={[
          styles.questsStrip,
          { backgroundColor: theme.surface, borderColor: theme.borderSubtle },
        ]}
      >
        <AppIcon name="egg" size={18} color={theme.primaryTextOnLight} />
        <Text style={[typography.labelMd, { color: theme.text, flex: 1 }]}>
          Daily Quests: {questsDoneCount}/3 Done
        </Text>
        <ClayButton
          variant="surface"
          size="sm"
          icon="calm"
          accessibilityLabel="Calm Focus Mode"
          onPress={() => router.push('/settings/calm-focus')}
          contentStyle={{ paddingHorizontal: 0, paddingVertical: 0 }}
          style={{ width: 56 }}
        />
      </Pressable>
    </View>
  );

  const ListFooter = (
    <View style={styles.footerBlock}>
      {adsSupported ? (
        <View
          style={[
            styles.adPlaceholder,
            { backgroundColor: theme.surface, borderColor: theme.borderSubtle },
          ]}
        >
          <Text style={[typography.caption, { color: theme.textMuted }]}>
            Sponsored (Play Families Contextual Slot)
          </Text>
        </View>
      ) : (
        <View style={styles.trustRow}>
          <AppIcon name="verified" size={16} color={theme.successTextOnLight} />
          <Text style={[typography.caption, { color: theme.textMuted }]}>
            Infinite Trail · Safe Zones Expand After Step 100 · Ad-Free
          </Text>
        </View>
      )}
    </View>
  );

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: calmFocusMode ? world.bgTintCalm : world.bgTint,
      }}
    >
      {/* Sticky Top HUD Bar */}
      <View
        style={[
          styles.hud,
          {
            paddingTop: insets.top + spacing.sm,
            backgroundColor: calmFocusMode ? world.bgTintCalm : world.bgTint,
            borderBottomColor: theme.borderSubtle,
          },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Switch profile, currently ${activeChildNickname}, level ${progress.level}`}
          onPress={() => router.push('/profile-switcher')}
          style={styles.avatarWrap}
        >
          <AvatarBadge
            avatarId={activeChildAvatar}
            size={48}
            borderColor={theme.primaryLip}
          />
          <View
            style={[
              styles.lvBadge,
              { backgroundColor: theme.primary, borderColor: theme.primaryLip },
            ]}
          >
            <Text style={[styles.lvText, { color: theme.primaryText }]}>
              Lv {progress.level}
            </Text>
          </View>
        </Pressable>

        <View style={styles.badgesRow}>
          <View
            style={[
              styles.hudBadge,
              { backgroundColor: theme.playSoft, borderColor: theme.play },
            ]}
          >
            <AppIcon name="flame" size={16} color={theme.playTextOnLight} />
            <Text style={[typography.labelMd, styles.num, { color: theme.playSoftText }]}>
              {progress.streakDays}
            </Text>
          </View>
          <View
            style={[
              styles.hudBadge,
              { backgroundColor: theme.primarySoft, borderColor: theme.primaryLip },
            ]}
          >
            <AppIcon name="star" size={16} color={theme.primaryTextOnLight} />
            <Text style={[typography.labelMd, styles.num, { color: theme.primaryText }]}>
              {progress.stars}
            </Text>
          </View>
          <View
            style={[
              styles.hudBadge,
              { backgroundColor: theme.successSoft, borderColor: theme.success },
            ]}
          >
            <AppIcon name="heart" size={15} color={theme.successTextOnLight} />
            <Text style={[typography.labelMd, styles.num, { color: theme.successSoftText }]}>
              {progress.petHappiness}%
            </Text>
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Parents Settings"
          onPress={() => setGateOpen(true)}
          style={[
            styles.lockBtn,
            { backgroundColor: theme.surface, borderColor: theme.borderSubtle },
          ]}
        >
          <AppIcon name="lock" size={20} color={theme.text} />
        </Pressable>
      </View>

      {/* Virtualized Infinite Winding Step Trail */}
      <FlatList
        ref={listRef}
        data={trailSteps}
        keyExtractor={(step) => `step-${step}`}
        renderItem={renderStep}
        ListHeaderComponent={ListHeader}
        ListFooterComponent={ListFooter}
        initialNumToRender={12}
        maxToRenderPerBatch={12}
        windowSize={9}
        removeClippedSubviews
        getItemLayout={(_, index) => ({
          length: ROW_HEIGHT,
          offset: ROW_HEIGHT * index,
          index,
        })}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: 120 + insets.bottom },
        ]}
      />

      <ParentalGate
        visible={gateOpen}
        reason="Open Parent Zone, Bilingual & Printable Worksheets"
        onCancel={() => setGateOpen(false)}
        onSuccess={() => {
          setGateOpen(false);
          router.push('/parent/dashboard');
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  hud: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
    borderBottomWidth: 2,
    gap: spacing.xs + 2,
  },
  avatarWrap: {
    position: 'relative',
  },
  lvBadge: {
    position: 'absolute',
    bottom: -4,
    right: -6,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: radius.full,
    borderWidth: 1.5,
  },
  lvText: {
    fontFamily: fonts.headline,
    fontSize: 10,
    fontVariant: ['tabular-nums'],
  },
  badgesRow: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  hudBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: radius.full,
    borderWidth: 2,
  },
  num: {
    fontVariant: ['tabular-nums'],
  },
  lockBtn: {
    width: touchTarget.min,
    height: touchTarget.min,
    borderRadius: radius.full,
    borderWidth: 2,
    borderBottomWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  headerBlock: {
    gap: spacing.sm + 4,
    marginBottom: spacing.md,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs + 2,
  },
  errorBanner: {
    borderRadius: radius.md,
    borderWidth: 1.5,
    padding: spacing.sm,
  },
  bannerBox: {
    borderRadius: radius.lg,
    borderWidth: 2,
    padding: spacing.sm + 2,
  },
  worldBanner: {
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    borderWidth: 2,
    borderBottomWidth: 6,
    padding: spacing.md,
    gap: spacing.sm + 2,
  },
  worldBannerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  worldIconPill: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  themeSwitchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  themeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.full,
    borderWidth: 1.5,
    minHeight: 38,
  },
  jumpBtn: {
    marginLeft: 'auto',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.full,
    backgroundColor: 'rgba(0,0,0,0.2)',
    minHeight: 38,
    justifyContent: 'center',
  },
  boostCard: {
    borderRadius: radius.lg,
    borderWidth: 2,
    borderBottomWidth: 5,
    padding: spacing.sm + 4,
  },
  boostRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  quickRow: {
    flexDirection: 'row',
    gap: spacing.xs + 2,
  },
  questsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: 2,
    paddingLeft: spacing.md,
    paddingRight: spacing.xs,
    paddingVertical: spacing.xs,
  },
  stepRow: {
    height: ROW_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  trailConnector: {
    position: 'absolute',
    width: 8,
    height: ROW_HEIGHT,
    borderRadius: 4,
    opacity: 0.45,
  },
  nodeCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  currentFoxBadge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  stepNode: {
    width: 92,
    height: 82,
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    borderWidth: 2.5,
    borderBottomWidth: 6,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  stepNum: {
    fontFamily: fonts.headline,
    fontSize: 24,
    lineHeight: 28,
    fontVariant: ['tabular-nums'],
  },
  stepTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  stepDomainTxt: {
    fontFamily: fonts.bodyBold,
    fontSize: 11,
  },
  safeZoneCard: {
    width: '100%',
    minHeight: 84,
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    borderWidth: 2.5,
    borderBottomWidth: 6,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    position: 'relative',
  },
  safeIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineFox: {
    width: 48,
    height: 48,
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
  },
  footerBlock: {
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  adPlaceholder: {
    borderRadius: radius.md,
    borderWidth: 1.5,
    padding: spacing.md,
    alignItems: 'center',
    width: '100%',
  },
  trustRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
});
