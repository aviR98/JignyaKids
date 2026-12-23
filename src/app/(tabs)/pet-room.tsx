import { Image } from 'expo-image';
import { useFocusEffect, useLocalSearchParams, useNavigation } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getCharacterConfig } from '@/characters/characterConfig';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { BuddyCanvas } from '@/components/BuddyCanvas';
import { BuddyStage } from '@/components/BuddyStage';
import { ClayButton } from '@/components/clay-button';
import { RealFriendReveal } from '@/components/RealFriendReveal';
import { SpeakerButton } from '@/components/speaker-button';
import { BUDDY_ROSTER, getBuddySpec, normalizeBuddyId } from '@/constants/buddies';
import { STITCH_IMAGES } from '@/constants/stitch-images';
import {
  DEFAULT_BUDDY_LOADOUT,
  WARDROBE_TIERS,
  findWardrobeItem,
  type GearSlot,
  type WardrobeItem,
} from '@/constants/wardrobe';
import { useBuddyAnimation } from '@/hooks/useBuddyAnimation';
import { speakPrompt, stopSpeech } from '@/services/audio';
import {
  selectActiveProgress,
  useAppStore,
  type TreatId,
} from '@/store/useAppStore';
import { useEffectiveCalmFocus } from '@/store/useChildStore';
import { buddyClayColors } from '@/theme/buddyColors';
import {
  clay,
  getThemePalette,
  radius,
  spacing,
  touchTarget,
  typography,
} from '@/theme/tokens';

type ShelfTab = 'treats' | 'wardrobe' | 'stickers';

const TREATS: readonly {
  id: TreatId;
  label: string;
  cost: number;
  happiness: number;
  fullness: number;
  icon: AppIconName;
}[] = [
  { id: 'star-berry', label: 'Star Berry', cost: 25, happiness: 10, fullness: 15, icon: 'berry' },
  { id: 'honey-cone', label: 'Honey Cone', cost: 50, happiness: 22, fullness: 30, icon: 'sparkle' },
];

function DockActionButton({
  testID,
  label,
  icon,
  bg,
  border,
  fg,
  buddyName,
  onPress,
}: {
  testID: string;
  label: string;
  icon: AppIconName;
  bg: string;
  border: string;
  fg: string;
  buddyName: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={`${label} ${buddyName}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.dockBtn,
        {
          backgroundColor: bg,
          borderColor: border,
          opacity: pressed ? 0.82 : 1,
          transform: [{ scale: pressed ? 0.95 : 1 }],
        },
      ]}
    >
      <AppIcon name={icon} size={20} color={fg} />
      <Text numberOfLines={1} style={[typography.caption, { color: fg }]}>
        {label}
      </Text>
    </Pressable>
  );
}

/**
 * Jiggy & Friends Care Treehouse + 10-Buddy 4-Tier Star Wardrobe (Stitch 4 & 24):
 * - 100% earned via Learning Stars (zero real money, zero loot boxes, zero Pro locks).
 * - Mix-and-match 3 slots (Hat, Outfit, Aura) + Color Theme per buddy.
 * - Hats (10★), Outfits (25★), Auras (50★), Themes (100★).
 * - Non-punitive care meters + tap-to-place Sticker Wall persisted per child.
 */
export default function PetRoomScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { height: windowHeight } = useWindowDimensions();
  const { character: routeCharacter } = useLocalSearchParams<{ character?: string }>();
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const effectiveCalm = useEffectiveCalmFocus();
  const progress = useAppStore(selectActiveProgress);
  const feedJiggy = useAppStore((s) => s.feedJiggy);
  const recordBuddyCare = useAppStore((s) => s.recordBuddyCare);
  const setSelectedWardrobeBuddy = useAppStore((s) => s.setSelectedWardrobeBuddy);
  const buyOrEquipGear = useAppStore((s) => s.buyOrEquipGear);
  const togglePlaceSticker = useAppStore((s) => s.togglePlaceSticker);
  const theme = getThemePalette(calmFocusMode);

  const [tab, setTab] = useState<ShelfTab>('wardrobe');
  const [gearSlot, setGearSlot] = useState<GearSlot>('hat');
  const [toast, setToast] = useState<string | null>(null);
  const [factState, setFactState] = useState<{ buddyId: string; idx: number }>({
    buddyId: 'jiggy',
    idx: 0,
  });
  const [isScreenFocused, setIsScreenFocused] = useState(true);
  const [isTouching3D, setIsTouching3D] = useState(false);
  const [isNapping, setIsNapping] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [presetYaw, setPresetYaw] = useState<number | null>(null);
  const [presetSeq, setPresetSeq] = useState(0);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollRef = useRef<ComponentRef<typeof ScrollView> | null>(null);
  const soundEnabled = useAppStore((s) => s.soundEnabled);

  const selectedBuddyId = useAppStore((s) => selectActiveProgress(s).selectedWardrobeBuddy ?? 'jiggy');
  const activeBuddy = getBuddySpec(selectedBuddyId);
  const factIndex = factState.buddyId === activeBuddy.id ? factState.idx : 0;
  const activeConfig = getCharacterConfig(activeBuddy.id);
  const {
    current: buddyAnimCurrent,
    play: buddyPlay,
    handleAnimationEnd: buddyOnEnd,
    reset: buddyReset,
  } = useBuddyAnimation(activeBuddy.id, {
    calmFocus: effectiveCalm,
    bedtimeMode: isNapping,
  });
  const loadout = progress.equippedByBuddy?.[activeBuddy.id] ?? DEFAULT_BUDDY_LOADOUT;
  const activeTier = WARDROBE_TIERS.find((t) => t.slot === gearSlot) ?? WARDROBE_TIERS[0];

  const hatItem = findWardrobeItem('hat', loadout.hat);
  const outfitItem = findWardrobeItem('outfit', loadout.outfit);
  const auraItem = findWardrobeItem('aura', loadout.aura);
  const colorThemeItem = findWardrobeItem('theme', loadout.theme);

  useEffect(() => {
    if (routeCharacter) {
      setSelectedWardrobeBuddy(normalizeBuddyId(routeCharacter));
    }
  }, [routeCharacter, setSelectedWardrobeBuddy]);

  useFocusEffect(
    useCallback(() => {
      setIsScreenFocused(true);
      return () => {
        setIsScreenFocused(false);
        setIsTouching3D(false);
        void stopSpeech();
      };
    }, []),
  );

  useEffect(() => {
    navigation.setOptions({
      tabBarStyle: isFullscreen ? { display: 'none' } : undefined,
    });
    return () => {
      navigation.setOptions({ tabBarStyle: undefined });
    };
  }, [isFullscreen, navigation]);

  useEffect(() => {
    return () => {
      setIsTouching3D(false);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    setIsTouching3D(false);
    setIsFullscreen((prev) => {
      const next = !prev;
      if (next) {
        scrollRef.current?.scrollTo({ y: 0, animated: false });
      }
      return next;
    });
  }, []);

  const showToast = (msg: string) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast(msg);
    toastTimerRef.current = setTimeout(() => setToast(null), 2400);
  };

  const triggerBounce = (celebrate = false) => {
    setIsNapping(false);
    buddyPlay(celebrate ? 'victory' : 'tap_react');
  };

  const handleStagePlayAnimation = useCallback(
    (next: Parameters<typeof buddyPlay>[0]) => {
      if (next !== 'sleepy_calm') {
        setIsNapping(false);
      }
      buddyPlay(next);
      if (next === 'victory') {
        const cfg = getCharacterConfig(normalizeBuddyId(selectedBuddyId));
        if (cfg.voice.encouragement.length > 0) {
          const lines = cfg.voice.encouragement;
          const line = lines[Math.floor(Math.random() * lines.length)];
          void speakPrompt(line, {
            language: 'en',
            soundEnabled,
            rate: cfg.voice.ttsRate * (effectiveCalm ? 0.85 : 1),
            pitch: cfg.voice.ttsPitch,
          });
        }
      }
    },
    [buddyPlay, selectedBuddyId, effectiveCalm, soundEnabled],
  );

  const isItemOwned = (item: WardrobeItem): boolean => {
    if (item.cost === 0) return true;
    if (item.slot === 'hat') return (progress.ownedHats ?? ['none']).includes(item.id as never);
    if (item.slot === 'outfit') return (progress.ownedOutfits ?? ['none']).includes(item.id as never);
    if (item.slot === 'aura') return (progress.ownedAuras ?? ['none']).includes(item.id as never);
    return (progress.ownedColorThemes ?? ['meadow']).includes(item.id as never);
  };

  const isItemEquipped = (item: WardrobeItem): boolean => {
    if (item.slot === 'hat') return loadout.hat === item.id;
    if (item.slot === 'outfit') return loadout.outfit === item.id;
    if (item.slot === 'aura') return loadout.aura === item.id;
    return loadout.theme === item.id;
  };

  const handleGearPress = (item: WardrobeItem) => {
    const owned = isItemOwned(item);
    const ok = buyOrEquipGear(item.slot, item.id, item.cost, activeBuddy.id);
    if (ok) {
      triggerBounce(!owned);
      showToast(
        owned
          ? `${activeBuddy.name} equipped ${item.label}!`
          : `Unlocked ${item.label} for ${activeBuddy.name}!`,
      );
    } else {
      showToast(`Earn ${item.cost - progress.stars} more stars to unlock ${item.label}.`);
    }
  };

  const handleFeed = (treat: (typeof TREATS)[number]) => {
    const res = feedJiggy(treat.id, treat.cost, treat.happiness, treat.fullness);
    if (res.ok) {
      triggerBounce(true);
      showToast(
        res.usedOwned
          ? `Yum! Used 1 free ${treat.label}! +${treat.happiness}% Happy`
          : `Yum! ${activeBuddy.name} loved the ${treat.label}! +${treat.happiness}% Happy`,
      );
    } else {
      showToast(`Play a puzzle to earn ${treat.cost - progress.stars} more stars!`);
    }
  };

  const handleCare = () => {
    setIsNapping(false);
    buddyPlay('head_pat');
    recordBuddyCare(activeBuddy.id);
    const line = activeConfig.voice.careThankYou;
    void speakPrompt(line, {
      language: 'en',
      soundEnabled,
      rate: activeConfig.voice.ttsRate * (effectiveCalm ? 0.85 : 1),
      pitch: activeConfig.voice.ttsPitch,
    });
    showToast(`${activeBuddy.name}: ${line}`);
  };

  const handleTickle = () => {
    setIsNapping(false);
    buddyPlay('belly_tickle');
    const line = activeConfig.voice.zoneLines.belly;
    void speakPrompt(line, {
      language: 'en',
      soundEnabled,
      rate: activeConfig.voice.ttsRate * (effectiveCalm ? 0.85 : 1),
      pitch: activeConfig.voice.ttsPitch,
    });
    showToast(`${activeBuddy.name}: ${line}`);
  };

  const handleSnackPlay = () => {
    setIsNapping(false);
    const res = feedJiggy(TREATS[0].id, TREATS[0].cost, TREATS[0].happiness, TREATS[0].fullness);
    buddyPlay('eat_treat');
    if (res.ok) {
      showToast(
        res.usedOwned
          ? `Nom nom! Free ${TREATS[0].label}! +${TREATS[0].happiness}% Happy`
          : `Nom nom! ${activeBuddy.name} loved the ${TREATS[0].label}!`,
      );
    } else {
      showToast(`Gentle berry nibble! Play a puzzle for more Star Berries.`);
    }
  };

  const handleDanceSpin = () => {
    setIsNapping(false);
    buddyPlay('dance_spin');
    setPresetYaw((prev) => (prev ?? 0) + Math.PI * 2);
    setPresetSeq((n) => n + 1);
    showToast(`Woohoo! Watch ${activeBuddy.name} spin 360°!`);
  };

  const handleSleepy = () => {
    if (!isNapping) {
      // Setting isNapping drives defaultIdle === 'sleepy_calm' without a stuck override.
      setIsNapping(true);
      const yawnLine = 'Yaaawn… goodnight! Time for a cozy nap.';
      void speakPrompt(yawnLine, {
        language: 'en',
        soundEnabled,
        rate: Math.max(0.72, activeConfig.voice.ttsRate * 0.8),
        pitch: activeConfig.voice.ttsPitch,
      });
      showToast(`Shh… cozy sleepy time for ${activeBuddy.name}.`);
    } else {
      setIsNapping(false);
      buddyPlay('tap_react');
      const wakeLine = `Good morning! ${activeBuddy.name} is awake and ready to play!`;
      void speakPrompt(wakeLine, {
        language: 'en',
        soundEnabled,
        rate: activeConfig.voice.ttsRate * (effectiveCalm ? 0.85 : 1),
        pitch: activeConfig.voice.ttsPitch,
      });
      showToast(wakeLine);
    }
  };

  const handleSelectBuddy = (buddyId: typeof activeBuddy.id) => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
    buddyReset();
    setIsNapping(false);
    setSelectedWardrobeBuddy(buddyId);
    setFactState({ buddyId, idx: 0 });
    setPresetYaw(0);
    setPresetSeq((n) => n + 1);
  };

  const fullscreenCanvasHeight = Math.max(380, windowHeight - insets.top - insets.bottom - 220);

  const renderDock = () => (
    <View style={styles.actionDock}>
      <DockActionButton
        testID="buddy-action-pet"
        label="Pet"
        icon="heart"
        bg={theme.playSoft}
        border={theme.play}
        fg={theme.playSoftText}
        buddyName={activeBuddy.name}
        onPress={handleCare}
      />
      <DockActionButton
        testID="buddy-action-tickle"
        label="Tickle"
        icon="sparkle"
        bg={theme.primarySoft}
        border={theme.primaryLip}
        fg={theme.primaryText}
        buddyName={activeBuddy.name}
        onPress={handleTickle}
      />
      <DockActionButton
        testID="buddy-action-snack"
        label="Snack"
        icon="cookie"
        bg={theme.successSoft}
        border={theme.success}
        fg={theme.successSoftText}
        buddyName={activeBuddy.name}
        onPress={handleSnackPlay}
      />
      <DockActionButton
        testID="buddy-action-spin"
        label="Spin"
        icon="refresh"
        bg={theme.skySoft}
        border={theme.sky}
        fg={theme.skySoftText}
        buddyName={activeBuddy.name}
        onPress={handleDanceSpin}
      />
      <DockActionButton
        testID="buddy-action-sleep"
        label={isNapping ? 'Wake' : 'Nap'}
        icon={isNapping ? 'sun' : 'moon'}
        bg={isNapping ? theme.primary : theme.magicSoft}
        border={isNapping ? theme.primaryLip : theme.magic}
        fg={isNapping ? theme.primaryText : theme.magicSoftText}
        buddyName={activeBuddy.name}
        onPress={handleSleepy}
      />
    </View>
  );

  const currentFact =
    activeConfig.pedagogy.animalFacts[factIndex % activeConfig.pedagogy.animalFacts.length];

  const stageBackgroundColor = effectiveCalm
    ? undefined
    : colorThemeItem
      ? colorThemeItem.tint(theme)
      : undefined;
  const stageBorder = auraItem ? auraItem.accent(theme) : colorThemeItem ? colorThemeItem.accent(theme) : theme.borderSubtle;
  const fsBg = isNapping
    ? buddyClayColors.stage.napNightTop
    : effectiveCalm
      ? buddyClayColors.stage.calmBg
      : (stageBackgroundColor ?? buddyClayColors.stage.sunnyTop);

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
                paddingBottom: 120 + insets.bottom,
              },
            ]
      }
    >
      {isFullscreen ? (
        <View style={styles.fullscreenHeader}>
          <View style={{ flex: 1 }}>
            <Text
              style={[
                typography.title,
                {
                  color: isNapping ? buddyClayColors.pureWhite : theme.text,
                  fontSize: 20,
                  lineHeight: 24,
                },
              ]}
            >
              {activeBuddy.name}
            </Text>
            <Text
              style={[
                typography.caption,
                {
                  color: isNapping ? buddyClayColors.stage.napBubbleLavender : theme.textMuted,
                },
              ]}
            >
              {isNapping ? 'Cozy Nap Mode · Tap Wake to play!' : `${activeBuddy.trait} · Drag to spin 360°`}
            </Text>
          </View>
          <Pressable
            testID="exit-fullscreen-btn"
            accessibilityRole="button"
            accessibilityLabel="Exit full screen playroom"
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
        /* Header */
        <View style={styles.header}>
          <View style={styles.titleRow}>
            <AppIcon name="home" size={22} color={theme.playTextOnLight} />
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={[
                typography.title,
                { color: theme.text, fontSize: 20, lineHeight: 26, flexShrink: 1 },
              ]}
            >
              Buddy Wardrobe
            </Text>
          </View>
          <View style={styles.headerRight}>
            <View
              style={[
                styles.starPill,
                { backgroundColor: theme.primarySoft, borderColor: theme.primaryLip },
              ]}
            >
              <AppIcon name="star" size={16} color={theme.primaryTextOnLight} />
              <Text style={[typography.labelMd, { color: theme.primaryText, fontVariant: ['tabular-nums'] }]}>
                {progress.stars}
              </Text>
            </View>
            <SpeakerButton
              compact
              text={`Welcome to the Buddy Wardrobe! You have ${progress.stars} stars. Customize ${activeBuddy.name} with hats, outfits, auras, and themes!`}
            />
          </View>
        </View>
      )}

      {/* Single persistent 3D Hero Stage (inline card ↔ fullscreen overlay, never unmounts) */}
      <View
        style={
          isFullscreen
            ? styles.fullscreenStageWrap
            : [
                styles.heroCard,
                {
                  borderColor: stageBorder,
                  boxShadow: calmFocusMode ? undefined : clay.cardShadow,
                },
              ]
        }
      >
        {/* Placed Stickers (inline view) */}
        {!isFullscreen
          ? progress.placedStickers.map((st) => (
              <Pressable
                key={st.name}
                accessibilityRole="button"
                accessibilityLabel={`Remove sticker ${st.name}`}
                onPress={() => {
                  togglePlaceSticker(st.name);
                  showToast(`Moved ${st.name} back to sticker shelf.`);
                }}
                style={[
                  styles.placedSticker,
                  {
                    left: `${Math.round(st.xPct * 100) - 10}%`,
                    top: `${Math.round(st.yPct * 100) - 8}%`,
                    backgroundColor: theme.primarySoft,
                    borderColor: theme.primaryLip,
                  },
                ]}
              >
                <AppIcon name="star" size={14} color={theme.primaryTextOnLight} />
                <Text numberOfLines={1} style={[styles.placedLabel, { color: theme.primaryText }]}>
                  {st.name}
                </Text>
              </Pressable>
            ))
          : null}

        <BuddyStage
          characterId={activeBuddy.id}
          animation={buddyAnimCurrent}
          calmFocus={effectiveCalm}
          onCare={handleCare}
          onPlayAnimation={handleStagePlayAnimation}
          onAnimationEnd={buddyOnEnd}
          render3D={
            isScreenFocused
              ? (stageProps) => (
                  <BuddyCanvas
                    characterId={activeBuddy.id}
                    animation={stageProps.animation}
                    calmFocus={stageProps.calmFocus}
                    speechPulse={stageProps.speechPulse}
                    onTap={stageProps.onTap}
                    onZoneTap={stageProps.onZoneTap}
                    onAnimationEnd={stageProps.onAnimationEnd}
                    paused={!isScreenFocused}
                    height={isFullscreen ? fullscreenCanvasHeight : 318}
                    stageBackgroundColor={stageBackgroundColor}
                    auraColor={auraItem ? auraItem.accent(theme) : activeConfig.palette.accent}
                    equippedLoadout={loadout}
                    presetYaw={presetYaw}
                    presetSeq={presetSeq}
                    napMode={isNapping}
                    isFullscreen={isFullscreen}
                    onToggleFullscreen={handleToggleFullscreen}
                    onInteractionChange={setIsTouching3D}
                  />
                )
              : undefined
          }
        />

        {!isFullscreen ? (
          <View
            style={[
              styles.stageFooterBar,
              { backgroundColor: theme.surface, borderTopColor: theme.borderSubtle },
            ]}
          >
            <Text style={[typography.labelMd, { color: theme.text }]}>
              {activeBuddy.name} · {activeBuddy.trait}
            </Text>
            <View style={styles.equippedStrip}>
              {[hatItem, outfitItem, auraItem]
                .filter((x): x is WardrobeItem => Boolean(x))
                .map((item) => (
                  <View
                    key={`${item.slot}-${item.id}`}
                    style={[
                      styles.equippedChip,
                      { backgroundColor: item.tint(theme), borderColor: item.accent(theme) },
                    ]}
                  >
                    <AppIcon name={item.icon} size={13} color={item.fg(theme)} />
                    <Text style={[typography.caption, { color: item.fg(theme) }]}>
                      {item.label}
                    </Text>
                  </View>
                ))}
            </View>
          </View>
        ) : null}
      </View>

      {isFullscreen ? (
        <>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.fsStripContent}
            style={styles.fsStrip}
          >
            {BUDDY_ROSTER.map((buddy) => {
              const selected = buddy.id === activeBuddy.id;
              return (
                <Pressable
                  key={`fs-${buddy.id}`}
                  testID={`pick-buddy-${buddy.id}`}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  accessibilityLabel={`Switch to ${buddy.name}`}
                  onPress={() => handleSelectBuddy(buddy.id)}
                  style={[
                    styles.fsAvatarPill,
                    {
                      backgroundColor: selected ? theme.primarySoft : theme.surface,
                      borderColor: selected ? theme.primaryLip : theme.borderSubtle,
                    },
                  ]}
                >
                  <Image
                    source={STITCH_IMAGES[buddy.stickerKey]}
                    style={styles.fsAvatarImg}
                    contentFit="cover"
                  />
                  <Text
                    numberOfLines={1}
                    style={[typography.caption, { color: theme.text, fontSize: 10 }]}
                  >
                    {buddy.name}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
          <View style={styles.fsDockWrap}>{renderDock()}</View>
        </>
      ) : (
        /* Talking-Tom Interactive Play Dock (>= 56px targets) */
        renderDock()
      )}

      {!isFullscreen && toast ? (
        <View
          style={[
            styles.toast,
            { backgroundColor: theme.successSoft, borderColor: theme.success },
          ]}
        >
          <Text style={[typography.labelMd, { color: theme.successSoftText, textAlign: 'center' }]}>
            {toast}
          </Text>
        </View>
      ) : null}

      {!isFullscreen ? (
        <>
      {/* ALL 10 Buddies Grid (2×5 — every character visible immediately!) */}
      <View style={styles.buddySection}>
        <Text style={[typography.labelMd, { color: theme.text }]}>
          All 10 3D Buddies (Tap to Switch · Drag Stage to Spin 360°)
        </Text>
        <View style={styles.buddyGrid}>
          {BUDDY_ROSTER.map((buddy) => {
            const selected = buddy.id === activeBuddy.id;
            return (
              <Pressable
                key={buddy.id}
                testID={`pick-buddy-${buddy.id}`}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                accessibilityLabel={`${buddy.name}, ${buddy.trait}`}
                onPress={() => handleSelectBuddy(buddy.id)}
                style={[
                  styles.buddyGridCell,
                  {
                    backgroundColor: selected ? theme.primarySoft : theme.surface,
                    borderColor: selected ? theme.primaryLip : theme.borderSubtle,
                  },
                ]}
              >
                <Image
                  source={STITCH_IMAGES[buddy.stickerKey]}
                  style={styles.buddyThumb}
                  contentFit="cover"
                />
                <Text
                  numberOfLines={1}
                  style={[typography.caption, { color: theme.text, fontSize: 11 }]}
                >
                  {buddy.name}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Positive Care Meters */}
      <View style={styles.metersRow}>
        <View
          style={[
            styles.meterCard,
            { backgroundColor: theme.surface, borderColor: theme.borderSubtle },
          ]}
        >
          <View style={styles.meterHead}>
            <AppIcon name="heart" size={16} color={theme.successTextOnLight} />
            <Text style={[typography.labelMd, { color: theme.text }]}>Happy</Text>
            <Text
              style={[
                typography.labelMd,
                { color: theme.successTextOnLight, marginLeft: 'auto', fontVariant: ['tabular-nums'] },
              ]}
            >
              {progress.petHappiness}%
            </Text>
          </View>
          <View style={[styles.track, { backgroundColor: theme.surfaceMuted }]}>
            <View
              style={[
                styles.fill,
                { width: `${progress.petHappiness}%`, backgroundColor: theme.success },
              ]}
            />
          </View>
        </View>

        <View
          style={[
            styles.meterCard,
            { backgroundColor: theme.surface, borderColor: theme.borderSubtle },
          ]}
        >
          <View style={styles.meterHead}>
            <AppIcon name="cookie" size={16} color={theme.playTextOnLight} />
            <Text style={[typography.labelMd, { color: theme.text }]}>Full</Text>
            <Text
              style={[
                typography.labelMd,
                { color: theme.playTextOnLight, marginLeft: 'auto', fontVariant: ['tabular-nums'] },
              ]}
            >
              {progress.petFullness}%
            </Text>
          </View>
          <View style={[styles.track, { backgroundColor: theme.surfaceMuted }]}>
            <View
              style={[
                styles.fill,
                { width: `${progress.petFullness}%`, backgroundColor: theme.play },
              ]}
            />
          </View>
        </View>
      </View>

      {/* Real-World Animal Fact Card & 10-Star Real Friend Photo Reveal */}
      <View
        style={[
          styles.emptyBox,
          { backgroundColor: theme.skySoft, borderColor: theme.sky },
        ]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', width: '100%', gap: spacing.sm }}>
          <AppIcon name="sparkle" size={20} color={theme.skyTextOnLight} />
          <Text style={[typography.labelMd, { color: theme.skySoftText, flex: 1 }]}>
            Real {activeConfig.species} Fact
          </Text>
          <SpeakerButton compact text={currentFact} />
        </View>
        <Text style={[typography.body, { color: theme.skySoftText, width: '100%' }]}>
          {currentFact}
        </Text>
        <ClayButton
          variant="surface"
          size="sm"
          label="Next Animal Fact"
          onPress={() => setFactState({ buddyId: activeBuddy.id, idx: factIndex + 1 })}
        />
      </View>

      <RealFriendReveal characterId={activeBuddy.id} />

      {/* Shelf Tabs (>= 56px targets) */}
      <View
        style={[
          styles.shelfTabs,
          { backgroundColor: theme.surfaceMuted, borderColor: theme.borderSubtle },
        ]}
      >
        {([
          { id: 'wardrobe', label: 'Wardrobe' },
          { id: 'treats', label: 'Treats' },
          { id: 'stickers', label: `Stickers (${progress.unlockedStickers.length})` },
        ] as const).map((entry) => {
          const active = tab === entry.id;
          return (
            <Pressable
              key={entry.id}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => setTab(entry.id)}
              style={[
                styles.shelfTabBtn,
                active && { backgroundColor: theme.surface, borderColor: theme.borderSubtle, borderWidth: 1.5 },
              ]}
            >
              <Text
                numberOfLines={1}
                style={[
                  typography.labelMd,
                  { color: active ? theme.text : theme.textMuted },
                ]}
              >
                {entry.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* 4-Tier 100%-Earned Wardrobe */}
      {tab === 'wardrobe' ? (
        <View style={{ gap: spacing.sm + 4 }}>
          <View style={styles.tierRow}>
            {WARDROBE_TIERS.map((tier) => {
              const active = tier.slot === gearSlot;
              return (
                <Pressable
                  key={tier.slot}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  onPress={() => setGearSlot(tier.slot)}
                  style={[
                    styles.tierPill,
                    {
                      backgroundColor: active ? theme.primary : theme.surface,
                      borderColor: active ? theme.primaryLip : theme.borderSubtle,
                      borderBottomWidth: active ? 5 : 3,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typography.labelMd,
                      { color: active ? theme.primaryText : theme.text },
                    ]}
                  >
                    {tier.label}
                  </Text>
                  <Text
                    style={[
                      typography.caption,
                      { color: active ? theme.primaryText : theme.primaryTextOnLight },
                    ]}
                  >
                    {tier.badge}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.itemsGrid}>
            {activeTier.items.map((item) => {
              const owned = isItemOwned(item);
              const equipped = isItemEquipped(item);
              return (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${item.label}. ${equipped ? 'Equipped' : owned ? 'Tap to equip' : `Unlock for ${item.cost} stars`}`}
                  onPress={() => handleGearPress(item)}
                  style={[
                    styles.itemCard,
                    {
                      backgroundColor: equipped ? theme.successSoft : theme.surface,
                      borderColor: equipped ? theme.success : theme.borderSubtle,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.itemIcon,
                      { backgroundColor: item.tint(theme), borderColor: item.accent(theme) },
                    ]}
                  >
                    <AppIcon name={item.icon} size={26} color={item.fg(theme)} />
                  </View>
                  <Text style={[typography.bodyBold, { color: theme.text, textAlign: 'center' }]}>
                    {item.label}
                  </Text>
                  <Text
                    style={[
                      typography.caption,
                      {
                        color: equipped
                          ? theme.successSoftText
                          : owned
                            ? theme.skyTextOnLight
                            : theme.primaryTextOnLight,
                      },
                    ]}
                  >
                    {equipped ? 'Equipped' : owned ? 'Equip Free' : `${item.cost} ★`}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.trustRow}>
            <AppIcon name="shield" size={16} color={theme.textMuted} />
            <Text style={[typography.caption, { color: theme.textMuted }]}>
              100% earned with Learning Stars · Zero loot boxes
            </Text>
          </View>
        </View>
      ) : null}

      {/* Treats Tab */}
      {tab === 'treats' ? (
        <View style={{ gap: spacing.sm + 2 }}>
          <ClayButton
            variant="primary"
            size="lg"
            icon="cookie"
            label={
              progress.ownedTreats['star-berry'] > 0
                ? `Feed Star Berry (${progress.ownedTreats['star-berry']} Free!)`
                : 'Feed Star Berry (25 Stars)'
            }
            fullWidth
            onPress={() => handleFeed(TREATS[0])}
          />
          <View style={styles.itemsGrid}>
            {TREATS.map((treat) => {
              const owned = progress.ownedTreats[treat.id];
              return (
                <Pressable
                  key={treat.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Feed ${treat.label}. ${owned > 0 ? `${owned} free owned` : `Costs ${treat.cost} stars`}`}
                  onPress={() => handleFeed(treat)}
                  style={[
                    styles.itemCard,
                    {
                      backgroundColor: theme.surface,
                      borderColor: treat.id === 'star-berry' ? theme.success : theme.primaryLip,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.itemIcon,
                      {
                        backgroundColor:
                          treat.id === 'star-berry' ? theme.successSoft : theme.primarySoft,
                        borderColor:
                          treat.id === 'star-berry' ? theme.success : theme.primaryLip,
                      },
                    ]}
                  >
                    <AppIcon
                      name={treat.icon}
                      size={28}
                      color={
                        treat.id === 'star-berry'
                          ? theme.successTextOnLight
                          : theme.primaryTextOnLight
                      }
                    />
                  </View>
                  <Text style={[typography.bodyBold, { color: theme.text }]}>
                    {treat.label}
                  </Text>
                  <Text style={[typography.caption, { color: theme.successTextOnLight }]}>
                    {owned > 0 ? `${owned} Free!` : `${treat.cost} ★`} · +{treat.happiness}%
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}

      {/* Stickers Tab */}
      {tab === 'stickers' ? (
        progress.unlockedStickers.length === 0 ? (
          <View
            style={[
              styles.emptyBox,
              { backgroundColor: theme.surface, borderColor: theme.borderSubtle },
            ]}
          >
            <AppIcon name="sparkle" size={28} color={theme.magic} />
            <Text style={[typography.bodyBold, { color: theme.text, textAlign: 'center' }]}>
              Trace a letter, reach a Safe Zone, or hatch a Mystery Egg to earn your first sticker!
            </Text>
          </View>
        ) : (
          <View style={styles.itemsGrid}>
            {progress.unlockedStickers.map((name) => {
              const placed = progress.placedStickers.some((s) => s.name === name);
              return (
                <Pressable
                  key={name}
                  accessibilityRole="button"
                  accessibilityLabel={`${name} sticker. ${placed ? 'Placed on treehouse, tap to remove' : 'Tap to place on treehouse'}`}
                  onPress={() => {
                    togglePlaceSticker(name);
                    showToast(
                      placed
                        ? `Removed ${name} from wall.`
                        : `Stuck ${name} onto the Treehouse!`,
                    );
                  }}
                  style={[
                    styles.itemCard,
                    {
                      backgroundColor: placed ? theme.primarySoft : theme.surface,
                      borderColor: placed ? theme.primaryLip : theme.borderSubtle,
                    },
                  ]}
                >
                  <AppIcon name="star" size={28} color={theme.primaryTextOnLight} />
                  <Text style={[typography.labelMd, { color: theme.text, textAlign: 'center' }]}>
                    {name}
                  </Text>
                  <Text style={[typography.caption, { color: theme.textMuted }]}>
                    {placed ? 'On Wall (Tap to remove)' : 'Tap to stick!'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )
      ) : null}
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
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  starPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.full,
    borderWidth: 2,
  },
  heroCard: {
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    borderWidth: 3,
    overflow: 'hidden',
    position: 'relative',
  },
  stageFooterBar: {
    width: '100%',
    paddingVertical: spacing.xs + 4,
    paddingHorizontal: spacing.md,
    borderTopWidth: 1.5,
    alignItems: 'center',
    gap: 4,
  },
  actionDock: {
    flexDirection: 'row',
    gap: 6,
  },
  dockBtn: {
    flex: 1,
    minHeight: touchTarget.min,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderBottomWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingHorizontal: 2,
  },
  heroBgImg: {
    ...StyleSheet.absoluteFill,
  },
  heroScrim: {
    ...StyleSheet.absoluteFill,
  },
  heroCenter: {
    alignItems: 'center',
    padding: spacing.md,
    gap: spacing.xs + 2,
    zIndex: 2,
  },
  auraRing: {
    width: 124,
    height: 124,
    borderRadius: 62,
    borderWidth: 5,
    padding: 4,
    overflow: 'hidden',
  },
  heroBuddyImg: {
    width: '100%',
    height: '100%',
    borderRadius: 56,
  },
  equippedStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
    marginTop: 4,
  },
  equippedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
    borderWidth: 1.5,
  },
  placedSticker: {
    position: 'absolute',
    zIndex: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.full,
    borderWidth: 1.5,
    maxWidth: 120,
  },
  placedLabel: {
    fontSize: 10,
    fontWeight: '700',
  },
  toast: {
    borderRadius: radius.lg,
    borderWidth: 2,
    padding: spacing.sm + 2,
  },
  buddySection: {
    gap: spacing.xs + 2,
  },
  buddyGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  buddyGridCell: {
    flexBasis: '18%',
    flexGrow: 1,
    minWidth: 56,
    minHeight: 72,
    borderRadius: radius.md,
    borderWidth: 2,
    borderBottomWidth: 3,
    paddingVertical: 5,
    paddingHorizontal: 2,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  buddyThumb: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  metersRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  meterCard: {
    flex: 1,
    borderRadius: radius.lg,
    borderWidth: 2,
    padding: spacing.sm + 4,
    gap: 6,
  },
  meterHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  track: {
    height: 12,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radius.full,
  },
  shelfTabs: {
    flexDirection: 'row',
    borderRadius: radius.full,
    borderWidth: 1.5,
    padding: 4,
    gap: 4,
  },
  shelfTabBtn: {
    flex: 1,
    minHeight: touchTarget.min,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  tierRow: {
    flexDirection: 'row',
    gap: 6,
  },
  tierPill: {
    flex: 1,
    minHeight: touchTarget.min,
    borderRadius: radius.md,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  itemsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm + 2,
  },
  itemCard: {
    width: '47%',
    flexGrow: 1,
    minHeight: 132,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderBottomWidth: 5,
    padding: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  itemIcon: {
    width: 56,
    height: 56,
    borderRadius: radius.lg,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyBox: {
    borderRadius: radius.lg,
    borderWidth: 2,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.sm,
  },
  trustRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 4,
  },
  fullscreenRoot: {
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  fullscreenHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xs,
    gap: spacing.sm,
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
  fullscreenStageWrap: {
    flex: 1,
    justifyContent: 'center',
  },
  fsStrip: {
    flexGrow: 0,
    maxHeight: 74,
  },
  fsStripContent: {
    paddingHorizontal: spacing.md,
    gap: 8,
    alignItems: 'center',
  },
  fsAvatarPill: {
    width: 58,
    minHeight: 62,
    borderRadius: radius.md,
    borderWidth: 2,
    paddingVertical: 4,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  fsAvatarImg: {
    width: 34,
    height: 34,
    borderRadius: 17,
  },
  fsDockWrap: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs + 2,
  },
});
