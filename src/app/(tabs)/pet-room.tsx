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
import { STITCH_IMAGES } from '@/constants/stitch-images';
import { stopSpeech } from '@/services/audio';
import {
  selectActiveProgress,
  useAppStore,
  type OutfitId,
  type TreatId,
} from '@/store/useAppStore';
import { clay, getThemePalette, radius, spacing, typography } from '@/theme/tokens';

type ShelfTab = 'treats' | 'outfits' | 'stickers';

const TREATS: {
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

const OUTFITS: {
  id: OutfitId;
  label: string;
  cost: number;
  color: string;
  icon: AppIconName;
}[] = [
  { id: 'galaxy-cape', label: 'Galaxy Cape', cost: 80, color: '#8B42D1', icon: 'moon' },
  { id: 'star-hat', label: 'Star Hat', cost: 60, color: '#FFD000', icon: 'star' },
  { id: 'cozy-scarf', label: 'Cozy Scarf', cost: 40, color: '#FF6B4A', icon: 'heart' },
];

/**
 * Jiggy's Care & Sticker Treehouse:
 * - Zero punitive hungry-pet penalties.
 * - Fixed feedJiggy (consumes owned treats first, never increments inventory on feed!).
 * - Visual outfit badges & interactive tap-to-place Sticker Wall persisted per child.
 * - Cleaned-up toast timer & bounce celebration on feed.
 */
export default function PetRoomScreen() {
  const insets = useSafeAreaInsets();
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const progress = useAppStore(selectActiveProgress);
  const feedJiggy = useAppStore((s) => s.feedJiggy);
  const buyOrEquipOutfit = useAppStore((s) => s.buyOrEquipOutfit);
  const togglePlaceSticker = useAppStore((s) => s.togglePlaceSticker);
  const systemReduced = useReducedMotion();
  const theme = getThemePalette(calmFocusMode);

  const [tab, setTab] = useState<ShelfTab>('treats');
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bounce = useSharedValue(1);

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

  const handleFeed = (treat: (typeof TREATS)[number]) => {
    const res = feedJiggy(treat.id, treat.cost, treat.happiness, treat.fullness);
    if (res.ok) {
      triggerBounce();
      showToast(
        res.usedOwned
          ? `Yum! Used 1 free ${treat.label}! +${treat.happiness}% Happy`
          : `Yum! Jiggy loved the ${treat.label}! +${treat.happiness}% Happy`,
      );
    } else {
      showToast(`Play a puzzle to earn ${treat.cost - progress.stars} more stars!`);
    }
  };

  const handleOutfit = (outfit: (typeof OUTFITS)[number]) => {
    const ok = buyOrEquipOutfit(outfit.id, outfit.cost);
    if (ok) {
      triggerBounce();
      showToast(`Jiggy is wearing ${outfit.label}!`);
    } else {
      showToast(`Earn ${outfit.cost - progress.stars} more stars to unlock ${outfit.label}.`);
    }
  };

  const equippedMeta = OUTFITS.find((o) => o.id === progress.equippedOutfit);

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
            Jiggy&apos;s Treehouse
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
            text={`Welcome to Jiggy's Treehouse! You have ${progress.stars} stars. Feed Jiggy a treat or decorate the room with outfits and stickers!`}
          />
        </View>
      </View>

      {/* Interactive Treehouse Hero with Visual Outfit & Placed Stickers */}
      <Animated.View
        style={[
          styles.heroCard,
          heroAnimStyle,
          {
            borderColor: equippedMeta ? equippedMeta.color : theme.borderSubtle,
            boxShadow: calmFocusMode ? undefined : clay.cardShadow,
          },
        ]}
      >
        <Image
          source={STITCH_IMAGES.jiggyTreehouse}
          style={styles.heroImg}
          contentFit="cover"
        />

        {/* Visual Outfit Overlay */}
        {equippedMeta ? (
          <View
            style={[
              styles.outfitOverlayBadge,
              { backgroundColor: equippedMeta.color, borderColor: '#FFFFFF' },
            ]}
          >
            <AppIcon
              name={equippedMeta.icon}
              size={22}
              color={equippedMeta.id === 'star-hat' ? '#1E293B' : '#FFFFFF'}
            />
          </View>
        ) : null}

        {/* Persisted Placed Stickers */}
        {progress.placedStickers.map((st) => (
          <Pressable
            key={st.name}
            accessibilityRole="button"
            accessibilityLabel={`Remove sticker ${st.name} from treehouse`}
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

        {equippedMeta ? (
          <View
            style={[
              styles.outfitTag,
              { backgroundColor: theme.magic, borderColor: theme.magicLip },
            ]}
          >
            <AppIcon name="sparkle" size={14} color="#FFD000" />
            <Text style={[typography.caption, { color: '#FFFFFF' }]}>
              Wearing: {equippedMeta.label}
            </Text>
          </View>
        ) : null}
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

      {/* Positive Care Meters (never punitive) */}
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

      {/* Shelf Tabs */}
      <View
        style={[
          styles.shelfTabs,
          { backgroundColor: theme.surfaceMuted, borderColor: theme.borderSubtle },
        ]}
      >
        {(['treats', 'outfits', 'stickers'] as const).map((key) => {
          const active = tab === key;
          return (
            <Pressable
              key={key}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => setTab(key)}
              style={[styles.shelfTabBtn, active && { backgroundColor: theme.surface }]}
            >
              <Text
                style={[
                  typography.labelMd,
                  { color: active ? theme.text : theme.textMuted },
                ]}
              >
                {key === 'treats' ? 'Treats' : key === 'outfits' ? 'Outfits' : `Stickers (${progress.unlockedStickers.length})`}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Shelf Content */}
      {tab === 'treats' ? (
        <View style={styles.itemsGrid}>
          {TREATS.map((treat) => {
            const owned = progress.ownedTreats[treat.id];
            return (
              <Pressable
                key={treat.id}
                accessibilityRole="button"
                accessibilityLabel={`Feed ${treat.label}. ${owned > 0 ? `${owned} free owned` : `Costs ${treat.cost} stars`}. Adds ${treat.happiness} percent happiness`}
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
      ) : null}

      {tab === 'outfits' ? (
        <View style={styles.itemsGrid}>
          {OUTFITS.map((outfit) => {
            const owned = progress.ownedOutfits.includes(outfit.id);
            const active = progress.equippedOutfit === outfit.id;
            return (
              <Pressable
                key={outfit.id}
                accessibilityRole="button"
                accessibilityLabel={`${outfit.label}. ${active ? 'Currently wearing' : owned ? 'Tap to equip' : `Unlock for ${outfit.cost} stars`}`}
                onPress={() => handleOutfit(outfit)}
                style={[
                  styles.itemCard,
                  {
                    backgroundColor: theme.surface,
                    borderColor: active ? theme.magic : theme.borderSubtle,
                  },
                ]}
              >
                <View style={[styles.itemIcon, { backgroundColor: outfit.color }]}>
                  <AppIcon
                    name={outfit.icon}
                    size={26}
                    color={outfit.id === 'star-hat' ? '#1E293B' : '#FFFFFF'}
                  />
                </View>
                <Text style={[typography.bodyBold, { color: theme.text }]}>
                  {outfit.label}
                </Text>
                <Text style={[typography.caption, { color: active ? theme.magic : theme.textMuted }]}>
                  {active ? 'Wearing' : owned ? 'Equip' : `${outfit.cost} Stars`}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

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
              Trace a letter or hatch a Mystery Egg to earn your first sticker!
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
                        : `Stuck ${name} onto Jiggy's Treehouse!`,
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
                  <Text
                    style={[
                      typography.labelMd,
                      { color: theme.text, textAlign: 'center' },
                    ]}
                  >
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
  },
  heroImg: {
    width: '100%',
    height: 230,
  },
  outfitOverlayBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placedSticker: {
    position: 'absolute',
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
  outfitTag: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.full,
    borderWidth: 1.5,
  },
  toast: {
    borderRadius: radius.lg,
    borderWidth: 2,
    padding: spacing.sm + 2,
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
    minHeight: 44,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm + 2,
  },
  itemCard: {
    width: '47%',
    flexGrow: 1,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderBottomWidth: 5,
    padding: spacing.md,
    alignItems: 'center',
    gap: 6,
  },
  itemIcon: {
    width: 56,
    height: 56,
    borderRadius: radius.lg,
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
});
