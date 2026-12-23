import { Image } from 'expo-image';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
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

import { AppIcon, type AppIconName } from '@/components/app-icon';
import { ClayButton } from '@/components/clay-button';
import { SpeakerButton } from '@/components/speaker-button';
import { BUDDY_ROSTER, getBuddySpec } from '@/constants/buddies';
import { STITCH_IMAGES } from '@/constants/stitch-images';
import {
  DEFAULT_BUDDY_LOADOUT,
  WARDROBE_TIERS,
  findWardrobeItem,
  type GearSlot,
  type WardrobeItem,
} from '@/constants/wardrobe';
import { stopSpeech } from '@/services/audio';
import {
  selectActiveProgress,
  useAppStore,
  type TreatId,
} from '@/store/useAppStore';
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

/**
 * Jiggy & Friends Care Treehouse + 10-Buddy 4-Tier Star Wardrobe (Stitch 4 & 24):
 * - 100% earned via Learning Stars (zero real money, zero loot boxes, zero Pro locks).
 * - Mix-and-match 3 slots (Hat, Outfit, Aura) + Color Theme per buddy.
 * - Hats (10★), Outfits (25★), Auras (50★), Themes (100★).
 * - Non-punitive care meters + tap-to-place Sticker Wall persisted per child.
 */
export default function PetRoomScreen() {
  const insets = useSafeAreaInsets();
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const progress = useAppStore(selectActiveProgress);
  const feedJiggy = useAppStore((s) => s.feedJiggy);
  const setSelectedWardrobeBuddy = useAppStore((s) => s.setSelectedWardrobeBuddy);
  const buyOrEquipGear = useAppStore((s) => s.buyOrEquipGear);
  const togglePlaceSticker = useAppStore((s) => s.togglePlaceSticker);
  const systemReduced = useReducedMotion();
  const theme = getThemePalette(calmFocusMode);

  const [tab, setTab] = useState<ShelfTab>('wardrobe');
  const [gearSlot, setGearSlot] = useState<GearSlot>('hat');
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bounce = useSharedValue(1);

  const activeBuddy = getBuddySpec(progress.selectedWardrobeBuddy ?? 'jiggy');
  const loadout = progress.equippedByBuddy?.[activeBuddy.id] ?? DEFAULT_BUDDY_LOADOUT;
  const activeTier = WARDROBE_TIERS.find((t) => t.slot === gearSlot) ?? WARDROBE_TIERS[0];

  const hatItem = findWardrobeItem('hat', loadout.hat);
  const outfitItem = findWardrobeItem('outfit', loadout.outfit);
  const auraItem = findWardrobeItem('aura', loadout.aura);
  const colorThemeItem = findWardrobeItem('theme', loadout.theme);

  useFocusEffect(
    useCallback(() => {
      return () => {
        void stopSpeech();
      };
    }, []),
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      cancelAnimation(bounce);
    };
  }, [bounce]);

  const showToast = (msg: string) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast(msg);
    toastTimerRef.current = setTimeout(() => setToast(null), 2400);
  };

  const triggerBounce = () => {
    if (calmFocusMode || systemReduced) return;
    bounce.set(
      withSequence(
        withTiming(1.04, { duration: 120 }),
        withSpring(1, { duration: 280, dampingRatio: 0.65 }),
      ),
    );
  };

  const heroAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: bounce.get() }],
  }));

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
      triggerBounce();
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
      triggerBounce();
      showToast(
        res.usedOwned
          ? `Yum! Used 1 free ${treat.label}! +${treat.happiness}% Happy`
          : `Yum! ${activeBuddy.name} loved the ${treat.label}! +${treat.happiness}% Happy`,
      );
    } else {
      showToast(`Play a puzzle to earn ${treat.cost - progress.stars} more stars!`);
    }
  };

  const stageBg = colorThemeItem ? colorThemeItem.tint(theme) : theme.surface;
  const stageBorder = auraItem ? auraItem.accent(theme) : colorThemeItem ? colorThemeItem.accent(theme) : theme.borderSubtle;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.canvasWarm }}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + spacing.md,
          paddingBottom: 120 + insets.bottom,
        },
      ]}
    >
      {/* Header */}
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

      {/* Interactive Hero Stage with Live Buddy + 3-Slot Badges + Aura Ring + Stickers */}
      <Animated.View
        style={[
          styles.heroCard,
          heroAnimStyle,
          {
            backgroundColor: stageBg,
            borderColor: stageBorder,
            boxShadow: calmFocusMode ? undefined : clay.cardShadow,
          },
        ]}
      >
        <Image
          source={STITCH_IMAGES.jiggyTreehouse}
          style={styles.heroBgImg}
          contentFit="cover"
        />
        <View style={[styles.heroScrim, { backgroundColor: theme.scrim }]} />

        {/* Placed Stickers */}
        {progress.placedStickers.map((st) => (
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
        ))}

        <View style={styles.heroCenter}>
          <View
            style={[
              styles.auraRing,
              {
                backgroundColor: auraItem ? auraItem.tint(theme) : activeBuddy.accentBg(theme),
                borderColor: auraItem ? auraItem.accent(theme) : theme.surface,
              },
            ]}
          >
            <Image
              source={STITCH_IMAGES[activeBuddy.stickerKey]}
              style={styles.heroBuddyImg}
              contentFit="cover"
            />
          </View>
          <Text style={[typography.heading, { color: theme.onAccent }]}>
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
                  <AppIcon name={item.icon} size={14} color={item.fg(theme)} />
                  <Text style={[typography.caption, { color: item.fg(theme) }]}>
                    {item.label}
                  </Text>
                </View>
              ))}
          </View>
        </View>
      </Animated.View>

      {toast ? (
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

      {/* 10-Buddy Horizontal Picker Strip (Stitch 24) */}
      <View style={styles.buddySection}>
        <Text style={[typography.labelMd, { color: theme.text }]}>
          Pick Your Buddy (10)
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.buddyStrip}
        >
          {BUDDY_ROSTER.map((buddy) => {
            const selected = buddy.id === activeBuddy.id;
            return (
              <Pressable
                key={buddy.id}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                accessibilityLabel={`${buddy.name}, ${buddy.trait}`}
                onPress={() => {
                  setSelectedWardrobeBuddy(buddy.id);
                  triggerBounce();
                }}
                style={[
                  styles.buddyPill,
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
                <Text style={[typography.caption, { color: theme.text }]}>
                  {buddy.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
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
    minHeight: 244,
    justifyContent: 'center',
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
  buddyStrip: {
    gap: spacing.sm,
    paddingVertical: 2,
  },
  buddyPill: {
    minWidth: 74,
    minHeight: 82,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderBottomWidth: 4,
    padding: spacing.xs + 2,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  buddyThumb: {
    width: 48,
    height: 48,
    borderRadius: 24,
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
});
