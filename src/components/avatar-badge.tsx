import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import {
  BUDDY_ROSTER,
  getBuddySpec,
  type ExplorerAvatarId,
} from '@/constants/buddies';
import { STITCH_IMAGES } from '@/constants/stitch-images';
import { useAppStore } from '@/store/useAppStore';
import { getThemePalette, radius, typography } from '@/theme/tokens';

/** All 10 3D claymorphic explorer buddy options for Onboarding & Profile Switcher. */
export const AVATAR_OPTIONS = BUDDY_ROSTER.map((b) => ({
  id: b.id,
  label: b.name,
  trait: b.trait,
  stickerKey: b.stickerKey,
}));

export function AvatarBadge({
  avatarId,
  size = 56,
  circular = true,
  showLabel = false,
  borderColor,
}: {
  avatarId: ExplorerAvatarId;
  size?: number;
  circular?: boolean;
  showLabel?: boolean;
  borderColor?: string;
}) {
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const theme = getThemePalette(calmFocusMode);
  const buddy = getBuddySpec(avatarId);
  const r = circular ? size / 2 : radius.lg;

  return (
    <View style={styles.wrap}>
      <View
        style={[
          styles.badge,
          {
            width: size,
            height: size,
            borderRadius: r,
            backgroundColor: buddy.accentBg(theme),
            borderColor: borderColor ?? buddy.accentLip(theme),
            borderWidth: 2.5,
          },
        ]}
      >
        <Image
          source={STITCH_IMAGES[buddy.stickerKey]}
          style={styles.photo}
          contentFit="cover"
        />
      </View>
      {showLabel ? (
        <Text style={[typography.caption, { color: theme.text }]}>{buddy.name}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    gap: 4,
  },
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderCurve: 'continuous',
  },
  photo: {
    width: '100%',
    height: '100%',
  },
});
