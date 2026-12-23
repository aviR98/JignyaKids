import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon, type AppIconName } from '@/components/app-icon';
import { ClayButton } from '@/components/clay-button';
import { ConfettiBurst } from '@/components/confetti-burst';
import { STITCH_IMAGES } from '@/constants/stitch-images';
import { updateChildProfileCounters } from '@/db/sqlite';
import {
  EPHEMERAL_CHILD_ID,
  QUEST_REWARDS,
  selectActiveProgress,
  useAppStore,
  type DailyQuestId,
} from '@/store/useAppStore';
import { clay, getThemePalette, radius, spacing, typography, type ThemePalette } from '@/theme/tokens';

const QUESTS: {
  id: DailyQuestId;
  title: string;
  reward: number;
  icon: AppIconName;
  getColor: (theme: ThemePalette) => string;
  route: '/game/sort-match?mode=math' | '/(tabs)/pet-room' | '/game/sort-match?mode=boost';
}[] = [
  {
    id: 'math-jungle',
    title: 'Play 1 Math Jungle Game',
    reward: QUEST_REWARDS['math-jungle'],
    icon: 'math',
    getColor: (t) => t.successLip,
    route: '/game/sort-match?mode=math',
  },
  {
    id: 'feed-berry',
    title: 'Feed Jiggy a Treat',
    reward: QUEST_REWARDS['feed-berry'],
    icon: 'berry',
    getColor: (t) => t.playLip,
    route: '/(tabs)/pet-room',
  },
  {
    id: 'memory-boost',
    title: 'Finish 2-Min Memory Boost',
    reward: QUEST_REWARDS['memory-boost'],
    icon: 'bolt',
    getColor: (t) => t.magic,
    route: '/game/sort-match?mode=boost',
  },
];

/**
 * Daily Quests with real daily rollover, auto-claiming unclaimed rewards on egg hatch,
 * rotating hatchling stickers, confetti celebration, and SQLite counter sync.
 */
export default function DailyQuestsScreen() {
  const insets = useSafeAreaInsets();
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const activeChildId = useAppStore((s) => s.activeChildId);
  const saveLocalProgress = useAppStore((s) => s.consentFlags.saveLocalProgress);
  const progress = useAppStore(selectActiveProgress);
  const ensureDailyRollover = useAppStore((s) => s.ensureDailyRollover);
  const claimQuest = useAppStore((s) => s.claimQuest);
  const hatchMysteryEgg = useAppStore((s) => s.hatchMysteryEgg);
  const theme = getThemePalette(calmFocusMode);

  const [hatchedBanner, setHatchedBanner] = useState<{
    sticker: string;
    bonusStars: number;
  } | null>(null);
  const bannerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useFocusEffect(
    useCallback(() => {
      ensureDailyRollover();
    }, [ensureDailyRollover]),
  );

  useEffect(() => {
    return () => {
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    };
  }, []);

  const doneCount = QUESTS.filter((q) => progress.questDone[q.id]).length;
  const allDone = doneCount === QUESTS.length;
  const unclaimedStars = QUESTS.filter(
    (q) => progress.questDone[q.id] && !progress.questClaimed[q.id],
  ).reduce((sum, q) => sum + q.reward, 0);

  const handleHatch = () => {
    const res = hatchMysteryEgg();
    if (!res.ok || !res.sticker) return;
    if (
      saveLocalProgress &&
      activeChildId &&
      activeChildId !== EPHEMERAL_CHILD_ID
    ) {
      void updateChildProfileCounters(
        activeChildId,
        progress.mysteryEggsEarned + 1,
        progress.stickersEarned + 1,
      ).catch(() => {});
    }
    if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    setHatchedBanner({ sticker: res.sticker, bonusStars: res.bonusStars });
    bannerTimerRef.current = setTimeout(() => setHatchedBanner(null), 3500);
  };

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
      <View style={styles.header}>
        <Text style={[typography.display, { color: theme.text }]}>Daily Quests</Text>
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
      </View>

      {/* Mystery Egg Hero Card */}
      <View
        style={[
          styles.eggCard,
          {
            backgroundColor: theme.magicSoft,
            borderColor: theme.magic,
            boxShadow: calmFocusMode ? undefined : clay.cardShadow,
          },
        ]}
      >
        <ConfettiBurst active={hatchedBanner !== null} />
        <View style={[styles.eggFrame, { borderColor: theme.surface }]}>
          <Image
            source={STITCH_IMAGES.rainbowEgg}
            style={{ width: '100%', height: '100%' }}
            contentFit="cover"
          />
        </View>

        <Text style={[typography.heading, { color: theme.magicSoftText, textAlign: 'center' }]}>
          {allDone
            ? 'Egg Ready to Hatch!'
            : doneCount === 2
              ? '2/3 Quests Done — Almost Hatching!'
              : doneCount === 1
                ? '1/3 Quests Done — Keep Exploring!'
                : 'Complete 3 Quests to Hatch Your Egg!'}
        </Text>

        <View style={[styles.track, { backgroundColor: theme.surface }]}>
          <View
            style={[
              styles.fill,
              {
                width: `${Math.round((doneCount / 3) * 100)}%`,
                backgroundColor: allDone ? theme.success : theme.magic,
              },
            ]}
          />
        </View>

        <Text style={[typography.caption, { color: theme.magicSoftText }]}>
          Eggs hatched: {progress.eggsHatched} · Resets daily · 100% earned by playing
        </Text>

        {allDone ? (
          <ClayButton
            variant="success"
            size="lg"
            icon="egg"
            label={
              unclaimedStars > 0
                ? `Hatch! (+${50 + unclaimedStars}★ incl. unclaimed)`
                : 'Hatch Mystery Egg! (+50★)'
            }
            fullWidth
            onPress={handleHatch}
          />
        ) : null}
      </View>

      {hatchedBanner ? (
        <View
          style={[
            styles.banner,
            { backgroundColor: theme.primarySoft, borderColor: theme.primaryLip },
          ]}
        >
          <Text style={[typography.heading, { color: theme.primaryText, textAlign: 'center' }]}>
            Woohoo! {hatchedBanner.sticker} sticker + {hatchedBanner.bonusStars} Stars!
          </Text>
        </View>
      ) : null}

      {/* Quest Cards */}
      <View style={{ gap: spacing.sm + 4 }}>
        {QUESTS.map((quest) => {
          const done = progress.questDone[quest.id];
          const claimed = progress.questClaimed[quest.id];
          return (
            <View
              key={quest.id}
              style={[
                styles.questRow,
                {
                  backgroundColor: theme.surface,
                  borderColor: done ? theme.success : theme.borderSubtle,
                },
              ]}
            >
              <View
                style={[
                  styles.questIcon,
                  { backgroundColor: done ? theme.successLip : quest.getColor(theme) },
                ]}
              >
                <AppIcon
                  name={done ? 'check' : quest.icon}
                  size={24}
                  color={theme.onAccent}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[typography.bodyBold, { color: theme.text }]}>
                  {quest.title}
                </Text>
                <Text style={[typography.caption, { color: theme.primaryTextOnLight }]}>
                  +{quest.reward} Stars
                </Text>
              </View>

              {done && !claimed ? (
                <ClayButton
                  variant="success"
                  size="sm"
                  label="Claim"
                  onPress={() => claimQuest(quest.id)}
                />
              ) : claimed ? (
                <View style={[styles.claimedPill, { backgroundColor: theme.successSoft }]}>
                  <AppIcon name="verified" size={16} color={theme.successTextOnLight} />
                  <Text style={[typography.caption, { color: theme.successSoftText }]}>
                    Claimed
                  </Text>
                </View>
              ) : (
                <ClayButton
                  variant="primary"
                  size="sm"
                  label="GO!"
                  onPress={() => router.navigate(quest.route)}
                />
              )}
            </View>
          );
        })}
      </View>

      <View style={styles.trustRow}>
        <AppIcon name="shield" size={16} color={theme.textMuted} />
        <Text style={[typography.caption, { color: theme.textMuted }]}>
          Zero paid loot boxes · Zero streak-loss guilt
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.lg,
    gap: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  starPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.full,
    borderWidth: 2,
  },
  eggCard: {
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    borderWidth: 2.5,
    padding: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm + 2,
    position: 'relative',
  },
  eggFrame: {
    width: 148,
    height: 148,
    borderRadius: 74,
    overflow: 'hidden',
    borderWidth: 4,
  },
  track: {
    width: '100%',
    height: 16,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radius.full,
  },
  banner: {
    borderRadius: radius.lg,
    borderWidth: 2,
    padding: spacing.md,
  },
  questRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderBottomWidth: 5,
    padding: spacing.md,
  },
  questIcon: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  claimedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.full,
  },
  trustRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
});
