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
import { GentleCelebrationOverlay } from '@/components/gentle-celebration-overlay';
import { OfflineModeBanner } from '@/components/gentle-system-banner';
import { ParentalGate } from '@/components/parental-gate';
import { SpeakerButton } from '@/components/speaker-button';
import {
  getBuddySpec,
  getTrailBuddyForDomain,
  type BuddyId,
} from '@/constants/buddies';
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

const ROW_HEIGHT = 128;
const CURVE_AMPLITUDE = 78;

type ActiveCelebration = {
  title: string;
  message: string;
  starsEarned: number;
  stickerName: string;
  buddyId: BuddyId;
};

/**
 * Activity registry keeping Phase 1 quick actions active and reserving clean slots
 * for Phase 2 & 3 pillars (never renders dead/coming-soon buttons).
 */
export const WONDER_ACTIVITY_SLOTS = [
  { id: 'tracing', label: 'Trace', icon: 'brush', variant: 'sky', route: '/game/tracing', active: true },
  { id: 'storybook', label: 'Stories', icon: 'book', variant: 'surface', route: '/game/storybook', active: true },
  { id: 'rhymes', label: 'Rhymes', icon: 'music', variant: 'magic', route: '/game/rhyme-recital', active: true },
  { id: 'co-play', label: 'Co-Play', icon: 'family', variant: 'play', route: '/game/co-play', active: true },
  { id: 'visual-logic', label: 'Logic', icon: 'psychology', variant: 'primary', route: '/game/visual-logic', active: true },
  { id: 'picture-jigsaw', label: 'Jigsaw', icon: 'puzzle', variant: 'success', route: '/game/picture-jigsaw', active: true },
  { id: 'image-flashcard', label: 'Flashcards', icon: 'shapes', variant: 'sky', route: '/game/image-flashcard', active: true },
  { id: 'word-flashcard', label: 'Spell', icon: 'globe', variant: 'magic', route: '/game/word-flashcard', active: true },
] as const;

/**
 * Infinite Windowed Winding Wonder Trail Hub:
 * - Virtualized FlatList S-curve trail (1, 2, 3...) with Safe Zones every 10 / 15 / 25 steps
 * - Tactile circular 3D stepping stones (88x88, 8px clay lip, 3-star mastery dots)
 * - Kid-safe EN | ಕನ್ನಡ quick-toggle pill in top HUD (purely switches content language)
 * - Rotates CHARACTER_BIBLE.md buddies along the trail (Hoppy, Coco, Rexy, Pip, Gaju, Ollie)
 * - Safe Zone reward claims open Stitch 23 GentleCelebrationOverlay
 * - 100% ad-free & offline-first
 */
export default function AdventureWorldMapScreen() {
  const insets = useSafeAreaInsets();
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const dyslexiaSpacing = useAppStore((s) => s.dyslexiaSpacing);
  const soundEnabled = useAppStore((s) => s.soundEnabled);
  const languageMode = useAppStore((s) => s.languageMode);
  const setLanguageMode = useAppStore((s) => s.setLanguageMode);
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

  const [dueCount, setDueCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);
  const [gateOpen, setGateOpen] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [celebration, setCelebration] = useState<ActiveCelebration | null>(null);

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

  useEffect(() => {
    if (calmFocusMode || systemReduced) {
      cancelAnimation(hopY);
      hopY.set(0);
      return;
    }
    hopY.set(
      withSequence(
        withTiming(-14, { duration: 150 }),
        withSpring(0, { duration: 300, dampingRatio: 0.65 }),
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
    bannerTimerRef.current = setTimeout(() => setBanner(null), 2600);
  };

  const handleToggleLanguage = () => {
    const next = languageMode === 'en' ? 'bilingual' : 'en';
    setLanguageMode(next);
    showBanner(next === 'en' ? 'Switched to English' : 'EN + ಕನ್ನಡ Bilingual active!');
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
      setCelebration({
        title: `${info.title}!`,
        message: `You reached Step ${step} and earned ${info.rewardStars} Wonder Stars!`,
        starsEarned: info.rewardStars,
        stickerName: info.stickerName,
        buddyId: info.tier === 'town' ? 'surya' : 'ollie',
      });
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
  const gajuSpec = getBuddySpec('gaju');
  const isKannadaActive = languageMode !== 'en';

  const renderStep: ListRenderItem<number> = ({ item: step }) => {
    const completed = completedSteps.includes(step);
    const isCurrent = step === currentStep;
    const locked = step > currentStep;
    const safeInfo = getSafeZoneInfo(step, selectedWorldTheme);
    const offsetX = Math.round(getStepCurveOffset(step) * CURVE_AMPLITUDE);
    const domain = getStepDomain(step, progress.superpowerFocus);
    const trailBuddy = getTrailBuddyForDomain(domain);
    const claimed = claimedSafeZones.includes(step);

    if (safeInfo) {
      const milestoneBuddy = getBuddySpec(safeInfo.tier === 'town' ? 'surya' : 'ollie');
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
            <View
              style={[
                styles.safeIcon,
                { backgroundColor: claimed ? theme.successLip : world.heroBg },
              ]}
            >
              <AppIcon
                name={claimed ? 'verified' : safeInfo.tier === 'town' ? 'trophy' : 'egg'}
                size={26}
                color={theme.onAccent}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text
                style={[
                  typography.labelMd,
                  { color: claimed ? theme.successSoftText : world.safeZoneText },
                ]}
              >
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
            <View
              style={[
                styles.milestoneBuddy,
                {
                  borderColor: theme.surface,
                  backgroundColor: milestoneBuddy.accentBg(theme),
                },
              ]}
            >
              <Image
                source={STITCH_IMAGES[milestoneBuddy.stickerKey]}
                style={styles.fillImg}
                contentFit="cover"
              />
            </View>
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

    const showCompanion = isCurrent || step % 3 === 1;
    const companionImg = isCurrent
      ? STITCH_IMAGES.jiggyHappy
      : STITCH_IMAGES[trailBuddy.stickerKey];
    const companionLabel = isCurrent ? 'Jiggy' : trailBuddy.name;

    return (
      <View style={styles.stepRow}>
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
          {showCompanion && offsetX >= 0 ? (
            <Animated.View
              style={[
                styles.companionBadge,
                isCurrent ? hopStyle : undefined,
                {
                  borderColor: theme.surface,
                  backgroundColor: isCurrent ? theme.playSoft : trailBuddy.accentBg(theme),
                },
              ]}
              accessible
              accessibilityLabel={`${companionLabel} on step ${step}`}
            >
              <Image source={companionImg} style={styles.fillImg} contentFit="cover" />
            </Animated.View>
          ) : null}

          <View
            style={[
              styles.nodeHalo,
              isCurrent && {
                borderColor: theme.primary,
                backgroundColor: theme.primarySoft,
              },
            ]}
          >
            <Pressable
              testID={`trail-node-${step}`}
              accessibilityRole="button"
              accessibilityLabel={`Step ${step}, ${domainLabel}${completed ? ', completed' : locked ? ', locked' : ', current step'}`}
              onPress={() => handlePressStep(step)}
              style={({ pressed }) => [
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
                  borderBottomWidth: pressed && !locked ? 3 : clay.lipDepthTrail,
                  transform: [{ translateY: pressed && !locked ? 3 : 0 }],
                  opacity: locked ? 0.68 : 1,
                  boxShadow: calmFocusMode || locked ? undefined : clay.buttonShadow,
                },
              ]}
            >
              <Text
                style={[
                  styles.stepNum,
                  { color: locked ? theme.textMuted : theme.text },
                ]}
              >
                {step}
              </Text>
              <Text
                numberOfLines={1}
                style={[
                  styles.stepDomainTxt,
                  { color: locked ? theme.textMuted : theme.text },
                ]}
              >
                {domainLabel}
              </Text>
              <View style={styles.starsDots}>
                {[0, 1, 2].map((idx) => (
                  <AppIcon
                    key={idx}
                    name={locked && idx === 1 ? 'lock' : 'star'}
                    size={11}
                    color={
                      completed
                        ? theme.primaryTextOnLight
                        : isCurrent && idx === 1
                          ? theme.text
                          : theme.borderSubtle
                    }
                  />
                ))}
              </View>
            </Pressable>
          </View>

          {showCompanion && offsetX < 0 ? (
            <Animated.View
              style={[
                styles.companionBadge,
                isCurrent ? hopStyle : undefined,
                {
                  borderColor: theme.surface,
                  backgroundColor: isCurrent ? theme.playSoft : trailBuddy.accentBg(theme),
                },
              ]}
              accessible
              accessibilityLabel={`${companionLabel} on step ${step}`}
            >
              <Image source={companionImg} style={styles.fillImg} contentFit="cover" />
            </Animated.View>
          ) : null}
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
        <View
          style={[
            styles.errorBanner,
            { backgroundColor: theme.playSoft, borderColor: theme.playLip },
          ]}
        >
          <Text style={[typography.caption, { color: theme.playTextOnLight }]}>{dbError}</Text>
        </View>
      ) : null}

      {banner ? (
        <View
          style={[
            styles.bannerBox,
            { backgroundColor: theme.primarySoft, borderColor: theme.primaryLip },
          ]}
        >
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
            <Text style={[typography.caption, { color: theme.bannerWarmText }]}>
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
            <Text style={[typography.caption, { color: world.heroText, opacity: 0.92 }]}>
              Step {currentStep} · Next Safe Zone: Step {nextSafe}
            </Text>
          </View>
          <View
            style={[
              styles.worldIconPill,
              { backgroundColor: theme.overlaySurfaceLight },
            ]}
          >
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
                    backgroundColor: active ? theme.primary : theme.overlaySurfaceLight,
                    borderColor: active ? theme.primaryLip : theme.overlayBorderLight,
                  },
                ]}
              >
                <AppIcon
                  name={spec.accentIcon}
                  size={18}
                  color={active ? theme.primaryText : theme.onAccent}
                />
                <Text
                  style={[
                    typography.labelMd,
                    { color: active ? theme.primaryText : theme.onAccent },
                  ]}
                >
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
            style={[styles.jumpBtn, { backgroundColor: theme.overlaySurfaceDim }]}
          >
            <Text style={[typography.labelMd, { color: theme.onAccent }]}>Jump ↓</Text>
          </Pressable>
        </View>
      </View>

      {/* Pinned Memory Boost Card with Gaju the Memory Giant */}
      <View
        style={[
          styles.boostCard,
          { backgroundColor: theme.magic, borderColor: theme.magicLip },
        ]}
      >
        <View style={styles.boostRow}>
          <View
            style={[
              styles.gajuAvatar,
              { borderColor: theme.surface, backgroundColor: gajuSpec.accentBg(theme) },
            ]}
          >
            <Image
              source={STITCH_IMAGES[gajuSpec.stickerKey]}
              style={styles.fillImg}
              contentFit="cover"
            />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[typography.caption, { color: theme.bannerHighlight }]}>
              {dueCount > 0 ? `${dueCount} Due · Spaced Review` : 'Gaju · 2-Min Boost'}
            </Text>
            <Text style={[typography.heading, { color: theme.magicText }]}>
              Memory Boost
            </Text>
          </View>
          <SpeakerButton
            compact
            text="Two minute Memory Boost with Gaju! Tap Play to review tricky spots."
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

      <OfflineModeBanner compact />

      {/* Active Activity Quick Grid (all 8 pillars, 2x4 chunky >= 56px tiles) */}
      <View style={styles.quickRow}>
        {WONDER_ACTIVITY_SLOTS.map((slot) => (
          <ClayButton
            key={slot.id}
            variant={slot.variant}
            size="sm"
            icon={slot.icon}
            label={slot.label}
            onPress={() => router.push(slot.route)}
            style={styles.quickTile}
          />
        ))}
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={() => router.navigate('/(tabs)/quests')}
        style={[
          styles.questsStrip,
          { backgroundColor: theme.surface, borderColor: theme.borderSubtle },
        ]}
      >
        <AppIcon name="egg" size={20} color={theme.primaryTextOnLight} />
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
          style={{ width: touchTarget.min }}
        />
      </Pressable>
    </View>
  );

  const ListFooter = (
    <View style={styles.footerBlock}>
      <View style={styles.trustRow}>
        <AppIcon name="verified" size={16} color={theme.successTextOnLight} />
        <Text style={[typography.caption, { color: theme.textMuted }]}>
          Infinite Trail · Safe Zones Expand After Step 100 · 100% Ad-Free
        </Text>
      </View>
    </View>
  );

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: calmFocusMode ? world.bgTintCalm : world.bgTint,
      }}
    >
      {/* Sticky Top HUD Bar with kid-safe EN | ಕನ್ನಡ Quick Toggle */}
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
            <AppIcon name="flame" size={15} color={theme.playTextOnLight} />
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
            <AppIcon name="star" size={15} color={theme.primaryTextOnLight} />
            <Text style={[typography.labelMd, styles.num, { color: theme.primaryText }]}>
              {progress.stars}
            </Text>
          </View>
        </View>

        {/* Kid-Safe EN | ಕನ್ನಡ Pill (purely switches content language, zero settings/links) */}
        <Pressable
          testID="hud-lang-toggle"
          accessibilityRole="button"
          accessibilityLabel={
            isKannadaActive
              ? 'Language is English and Kannada. Tap to switch to English only.'
              : 'Language is English. Tap to turn on Kannada bilingual mode.'
          }
          onPress={handleToggleLanguage}
          style={[
            styles.langTogglePill,
            {
              backgroundColor: isKannadaActive ? theme.skySoft : theme.surface,
              borderColor: isKannadaActive ? theme.sky : theme.borderSubtle,
            },
          ]}
        >
          <Text
            style={[
              typography.caption,
              { color: isKannadaActive ? theme.skySoftText : theme.text },
            ]}
          >
            {isKannadaActive ? 'EN · ಕನ್ನಡ' : 'EN'}
          </Text>
        </Pressable>

        <Pressable
          testID="parent-zone-btn"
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

      <GentleCelebrationOverlay
        visible={celebration !== null}
        buddyId={celebration?.buddyId ?? 'ollie'}
        title={celebration?.title}
        message={celebration?.message}
        starsEarned={celebration?.starsEarned}
        stickerName={celebration?.stickerName}
        wonderStars={3}
        ctaLabel="Continue Trail"
        onContinue={() => setCelebration(null)}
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
    gap: 6,
  },
  avatarWrap: {
    position: 'relative',
    minWidth: touchTarget.min,
    minHeight: touchTarget.min,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lvBadge: {
    position: 'absolute',
    bottom: 0,
    right: -2,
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
    paddingVertical: 6,
    borderRadius: radius.full,
    borderWidth: 2,
  },
  langTogglePill: {
    minHeight: touchTarget.min,
    minWidth: touchTarget.min,
    paddingHorizontal: 10,
    borderRadius: radius.full,
    borderWidth: 2,
    borderBottomWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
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
    gap: 6,
    paddingHorizontal: 14,
    borderRadius: radius.full,
    borderWidth: 1.5,
    minHeight: touchTarget.min,
    justifyContent: 'center',
  },
  jumpBtn: {
    marginLeft: 'auto',
    paddingHorizontal: 14,
    borderRadius: radius.full,
    minHeight: touchTarget.min,
    minWidth: touchTarget.min,
    alignItems: 'center',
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
  gajuAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    overflow: 'hidden',
    flexShrink: 0,
  },
  quickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  quickTile: {
    width: '47%',
    flexGrow: 1,
  },
  questsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: touchTarget.comfortable,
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
    gap: spacing.sm + 2,
  },
  companionBadge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    overflow: 'hidden',
    borderWidth: 3,
  },
  nodeHalo: {
    padding: 5,
    borderRadius: 56,
    borderWidth: 3,
    borderColor: 'transparent',
  },
  stepNode: {
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
  },
  stepNum: {
    fontFamily: fonts.headline,
    fontSize: 24,
    lineHeight: 26,
    fontVariant: ['tabular-nums'],
  },
  stepDomainTxt: {
    fontFamily: fonts.bodyBold,
    fontSize: 11,
    lineHeight: 13,
  },
  starsDots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  safeZoneCard: {
    width: '100%',
    minHeight: 88,
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    borderWidth: 2.5,
    borderBottomWidth: clay.lipDepthTrail,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
  },
  safeIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  milestoneBuddy: {
    width: 52,
    height: 52,
    borderRadius: 26,
    overflow: 'hidden',
    borderWidth: 2.5,
  },
  fillImg: {
    width: '100%',
    height: '100%',
  },
  footerBlock: {
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  trustRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
});
