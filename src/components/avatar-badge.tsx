import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { AppIcon, type AppIconName } from '@/components/app-icon';
import { STITCH_IMAGES } from '@/constants/stitch-images';
import type { ExplorerAvatarId } from '@/store/useAppStore';
import { palette, radius, typography } from '@/theme/tokens';

export const AVATAR_OPTIONS: {
  id: ExplorerAvatarId;
  label: string;
  bg: string;
  lip: string;
  iconColor: string;
  icon: AppIconName;
  photo?: number;
}[] = [
  {
    id: 'lion',
    label: 'Lion',
    bg: '#FFD000',
    lip: '#E09F00',
    iconColor: '#1E293B',
    icon: 'star',
    photo: STITCH_IMAGES.explorerLion,
  },
  {
    id: 'panda',
    label: 'Panda',
    bg: '#2ECC71',
    lip: '#219653',
    iconColor: '#1E293B',
    icon: 'calm',
    photo: STITCH_IMAGES.explorerPanda,
  },
  {
    id: 'fox',
    label: 'Jiggy',
    bg: '#FF8552',
    lip: '#D95D39',
    iconColor: '#FFFFFF',
    icon: 'heart',
    photo: STITCH_IMAGES.jiggyHappy,
  },
  {
    id: 'bunny',
    label: 'Bunny',
    bg: '#FFE4DE',
    lip: '#FF6B4A',
    iconColor: '#9A3412',
    icon: 'sparkle',
  },
  {
    id: 'turtle',
    label: 'Turtle',
    bg: '#DCFCE7',
    lip: '#219653',
    iconColor: '#14532D',
    icon: 'forest',
  },
  {
    id: 'owl',
    label: 'Owl',
    bg: '#F3E8FF',
    lip: '#6A2DA6',
    iconColor: '#4C1D95',
    icon: 'moon',
  },
];

export function AvatarBadge({
  avatarId,
  size = 52,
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
  const spec = AVATAR_OPTIONS.find((a) => a.id === avatarId) ?? AVATAR_OPTIONS[0];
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
            backgroundColor: spec.bg,
            borderColor: borderColor ?? spec.lip,
            borderWidth: 2.5,
          },
        ]}
      >
        {spec.photo ? (
          <Image
            source={spec.photo}
            style={{ width: '100%', height: '100%' }}
            contentFit="cover"
          />
        ) : (
          <View style={styles.iconBadgeInner}>
            <View
              style={[
                styles.gloss,
                { width: size * 0.65, height: size * 0.25, borderRadius: size },
              ]}
            />
            <AppIcon name={spec.icon} size={Math.round(size * 0.48)} color={spec.iconColor} />
          </View>
        )}
      </View>
      {showLabel ? (
        <Text style={[typography.caption, { color: palette.text }]}>{spec.label}</Text>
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
  iconBadgeInner: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  gloss: {
    position: 'absolute',
    top: 4,
    backgroundColor: 'rgba(255,255,255,0.55)',
  },
});
