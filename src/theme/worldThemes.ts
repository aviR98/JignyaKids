import type { AppIconName } from '@/components/app-icon';
import type { WorldThemeId } from '@/engine/worldTrail';

export type WorldThemeSpec = {
  id: WorldThemeId;
  label: string;
  tagline: string;
  bgTint: string;
  bgTintCalm: string;
  heroBg: string;
  heroLip: string;
  heroText: string;
  trailLine: string;
  nodeCompleted: string;
  nodeCompletedLip: string;
  nodeCurrent: string;
  nodeCurrentLip: string;
  safeZoneBg: string;
  safeZoneBorder: string;
  safeZoneText: string;
  accentIcon: AppIconName;
  secondaryIcon: AppIconName;
  soundCue: string;
  propsLabel: string;
};

export const WORLD_THEMES: Record<WorldThemeId, WorldThemeSpec> = {
  cowboy: {
    id: 'cowboy',
    label: 'Cowboy Canyon',
    tagline: 'Sunny mesas, campfires & golden stars',
    bgTint: '#FFF6E5',
    bgTintCalm: '#F4F1EB',
    heroBg: '#B45309', // >= 5.0:1 with white text
    heroLip: '#78350F',
    heroText: '#FFFFFF',
    trailLine: '#D97706',
    nodeCompleted: '#FFD000',
    nodeCompletedLip: '#B45309',
    nodeCurrent: '#FF6B4A',
    nodeCurrentLip: '#C2410C',
    safeZoneBg: '#FEF3C7',
    safeZoneBorder: '#D97706',
    safeZoneText: '#78350F',
    accentIcon: 'sun',
    secondaryIcon: 'star',
    soundCue: 'Yeehaw! Saddle up in Cowboy Canyon with Jiggy!',
    propsLabel: 'Campfires · Horseshoes · Mesa Trails',
  },
  forest: {
    id: 'forest',
    label: 'Whispering Forest',
    tagline: 'Mossy glades, acorns & cozy treehouses',
    bgTint: '#F2FBF4',
    bgTintCalm: '#EEF3EF',
    heroBg: '#166534', // >= 7.1:1 with white text
    heroLip: '#14532D',
    heroText: '#FFFFFF',
    trailLine: '#219653',
    nodeCompleted: '#2ECC71',
    nodeCompletedLip: '#166534',
    nodeCurrent: '#FFD000',
    nodeCurrentLip: '#B45309',
    safeZoneBg: '#DCFCE7',
    safeZoneBorder: '#219653',
    safeZoneText: '#14532D',
    accentIcon: 'forest',
    secondaryIcon: 'calm',
    soundCue: 'Welcome to Whispering Forest! Birds are singing for Jiggy!',
    propsLabel: 'Treehouses · Acorns · Mossy Trails',
  },
};

export function getWorldTheme(id: WorldThemeId): WorldThemeSpec {
  return WORLD_THEMES[id] ?? WORLD_THEMES.forest;
}
