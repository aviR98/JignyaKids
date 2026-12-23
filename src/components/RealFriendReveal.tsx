import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { getCharacterConfig, type CharacterId } from '@/characters/characterConfig';
import { AppIcon } from '@/components/app-icon';
import { SpeakerButton } from '@/components/speaker-button';
import { useActiveCharacterStars } from '@/store/useChildStore';
import { useAppStore } from '@/store/useAppStore';
import {
  getDyslexiaTextStyle,
  getThemePalette,
  radius,
  spacing,
  typography,
} from '@/theme/tokens';

export type RealPhotoSource = number | { uri: string };

const REAL_ANIMAL_PHOTOS: Partial<Record<CharacterId, RealPhotoSource>> = {
  jiggy: require('../../assets/images/real-animals/jiggy.jpg'),
  barnaby: require('../../assets/images/real-animals/barnaby.jpg'),
  mochi: require('../../assets/images/real-animals/mochi.jpg'),
  surya: require('../../assets/images/real-animals/surya.jpg'),
  hoppy: require('../../assets/images/real-animals/hoppy.jpg'),
  gaju: require('../../assets/images/real-animals/gaju.jpg'),
  rexy: require('../../assets/images/real-animals/rexy.jpg'),
  coco: require('../../assets/images/real-animals/coco.jpg'),
  ollie: require('../../assets/images/real-animals/ollie.jpg'),
  pip: require('../../assets/images/real-animals/pip.jpg'),
};

export const REAL_FRIEND_UNLOCK_STARS = 10;

/**
 * Resolves the bundled 800×800 offline wildlife photo for a buddy, or null if absent.
 */
export function resolveRealPhoto(characterId: CharacterId): RealPhotoSource | null {
  return REAL_ANIMAL_PHOTOS[characterId] ?? null;
}

export interface RealFriendRevealProps {
  characterId: CharacterId;
  /** Optional override for previewing in dev screens. */
  forceUnlocked?: boolean;
}

/**
 * Bridges cartoon buddy -> real animal in nature.
 * Unlocks after earning 10 Learning Stars with that character (zero paid unlocks).
 */
export function RealFriendReveal({
  characterId,
  forceUnlocked = false,
}: RealFriendRevealProps) {
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const dyslexiaSpacing = useAppStore((s) => s.dyslexiaSpacing);
  const theme = getThemePalette(calmFocusMode);
  const config = getCharacterConfig(characterId);
  const characterStars = useActiveCharacterStars(characterId);
  const unlocked = forceUnlocked || characterStars >= REAL_FRIEND_UNLOCK_STARS;
  const photo = resolveRealPhoto(characterId);

  if (!unlocked) {
    const pct = Math.min(100, Math.round((characterStars / REAL_FRIEND_UNLOCK_STARS) * 100));
    return (
      <View
        style={[
          styles.card,
          { backgroundColor: theme.surface, borderColor: theme.borderSubtle },
        ]}
      >
        <View style={styles.lockedRow}>
          <View
            style={[
              styles.lockBadge,
              { backgroundColor: theme.primarySoft, borderColor: theme.primaryLip },
            ]}
          >
            <AppIcon name="pets" size={24} color={theme.primaryTextOnLight} />
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Text
              style={[
                typography.bodyBold,
                getDyslexiaTextStyle(dyslexiaSpacing, 20),
                { color: theme.text },
              ]}
            >
              Real Friend Photo ({characterStars}/{REAL_FRIEND_UNLOCK_STARS} ★)
            </Text>
            <Text style={[typography.caption, { color: theme.textMuted }]}>
              Earn {REAL_FRIEND_UNLOCK_STARS - characterStars} more stars with {config.name} to
              say hello to a real {config.species.toLowerCase()}!
            </Text>
            <View style={[styles.track, { backgroundColor: theme.surfaceMuted }]}>
              <View
                style={[
                  styles.fill,
                  { width: `${pct}%`, backgroundColor: theme.primary },
                ]}
              />
            </View>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View
      testID={`real-friend-card-${characterId}`}
      style={[
        styles.card,
        { backgroundColor: theme.successSoft, borderColor: theme.success },
      ]}
    >
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text
            style={[
              typography.heading,
              getDyslexiaTextStyle(dyslexiaSpacing, 24),
              { color: theme.successSoftText },
            ]}
          >
            {config.pedagogy.realFriendTitle}
          </Text>
          <Text style={[typography.caption, { color: theme.successSoftText }]}>
            Real Friend Unlocked
          </Text>
        </View>
        <SpeakerButton
          compact
          text={`${config.pedagogy.realFriendTitle} ${config.pedagogy.realFriendCaption}`}
        />
      </View>

      {photo ? (
        <Image
          source={photo}
          style={styles.photo}
          contentFit="cover"
          transition={220}
          accessibilityLabel={`Real photograph of a calm ${config.species.toLowerCase()} in nature`}
        />
      ) : (
        <View
          style={[
            styles.placeholder,
            { backgroundColor: theme.canvasWarm, borderColor: theme.borderSubtle },
          ]}
        >
          <AppIcon name="pets" size={40} color={theme.textMuted} />
          <Text style={[typography.bodyBold, { color: theme.textMuted }]}>
            Real {config.species} photo arriving soon
          </Text>
        </View>
      )}

      <Text
        style={[
          typography.body,
          getDyslexiaTextStyle(dyslexiaSpacing, 22),
          { color: theme.successSoftText },
        ]}
      >
        {config.pedagogy.realFriendCaption}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    borderRadius: radius.xl,
    borderWidth: 2,
    padding: spacing.md,
    gap: spacing.sm,
  },
  lockedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 4,
  },
  lockBadge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  track: {
    height: 10,
    borderRadius: radius.full,
    overflow: 'hidden',
    marginTop: 2,
  },
  fill: {
    height: '100%',
    borderRadius: radius.full,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  photo: {
    width: '100%',
    aspectRatio: 1,
    maxHeight: 280,
    borderRadius: radius.lg,
  },
  placeholder: {
    width: '100%',
    height: 180,
    borderRadius: radius.lg,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
});
