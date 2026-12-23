import type { AppIconName } from '@/components/app-icon';
import type { ThemePalette } from '@/theme/tokens';

export type GearSlot = 'hat' | 'outfit' | 'aura' | 'theme';

export type HatId = 'none' | 'explorer-cap' | 'wonder-crown' | 'rainbow-beanie' | 'space-helmet';
export type OutfitId =
  | 'none'
  | 'star-cape'
  | 'ranger-vest'
  | 'painter-smock'
  | 'galaxy-suit'
  // Legacy V1 IDs preserved for existing MMKV profiles
  | 'galaxy-cape'
  | 'star-hat'
  | 'cozy-scarf';
export type AuraId = 'none' | 'sunny-glow' | 'mint-sparkle' | 'cloud-mist' | 'dream-shimmer';
export type BuddyThemeId = 'meadow' | 'ocean' | 'berry' | 'starlight';

export type BuddyLoadout = {
  hat: HatId;
  outfit: OutfitId;
  aura: AuraId;
  theme: BuddyThemeId;
};

export const DEFAULT_BUDDY_LOADOUT: BuddyLoadout = {
  hat: 'none',
  outfit: 'none',
  aura: 'none',
  theme: 'meadow',
};

export type WardrobeItem = {
  id: HatId | OutfitId | AuraId | BuddyThemeId;
  slot: GearSlot;
  label: string;
  cost: number;
  icon: AppIconName;
  tint: (t: ThemePalette) => string;
  accent: (t: ThemePalette) => string;
  fg: (t: ThemePalette) => string;
};

/**
 * 100% Earned Star Customization Catalog (zero paid loot boxes, zero Pro locks).
 * Matches Stitch Screen 24 & CHARACTER_BIBLE.md §11:
 * Hats (10★), Outfits (25★), Auras (50★), Buddy Color Themes (100★).
 */
export const WARDROBE_TIERS: readonly {
  slot: GearSlot;
  label: string;
  badge: string;
  items: readonly WardrobeItem[];
}[] = [
  {
    slot: 'hat',
    label: 'Hats',
    badge: '10★',
    items: [
      {
        id: 'explorer-cap',
        slot: 'hat',
        label: 'Explorer Cap',
        cost: 10,
        icon: 'sun',
        tint: (t) => t.primarySoft,
        accent: (t) => t.primaryLip,
        fg: (t) => t.primaryText,
      },
      {
        id: 'wonder-crown',
        slot: 'hat',
        label: 'Wonder Crown',
        cost: 10,
        icon: 'certificate',
        tint: (t) => t.primary,
        accent: (t) => t.primaryLip,
        fg: (t) => t.primaryText,
      },
      {
        id: 'rainbow-beanie',
        slot: 'hat',
        label: 'Rainbow Beanie',
        cost: 10,
        icon: 'child',
        tint: (t) => t.playSoft,
        accent: (t) => t.playLip,
        fg: (t) => t.playSoftText,
      },
      {
        id: 'space-helmet',
        slot: 'hat',
        label: 'Space Helmet',
        cost: 15,
        icon: 'sparkle',
        tint: (t) => t.skySoft,
        accent: (t) => t.sky,
        fg: (t) => t.skySoftText,
      },
    ],
  },
  {
    slot: 'outfit',
    label: 'Outfits',
    badge: '25★',
    items: [
      {
        id: 'star-cape',
        slot: 'outfit',
        label: 'Star Cape',
        cost: 25,
        icon: 'bolt',
        tint: (t) => t.magic,
        accent: (t) => t.magicLip,
        fg: (t) => t.magicText,
      },
      {
        id: 'ranger-vest',
        slot: 'outfit',
        label: 'Ranger Vest',
        cost: 25,
        icon: 'shield',
        tint: (t) => t.success,
        accent: (t) => t.successLip,
        fg: (t) => t.successText,
      },
      {
        id: 'painter-smock',
        slot: 'outfit',
        label: 'Painter Smock',
        cost: 25,
        icon: 'brush',
        tint: (t) => t.play,
        accent: (t) => t.playLip,
        fg: (t) => t.playText,
      },
      {
        id: 'galaxy-suit',
        slot: 'outfit',
        label: 'Galaxy Suit',
        cost: 35,
        icon: 'globe',
        tint: (t) => t.sky,
        accent: (t) => t.skyLip,
        fg: (t) => t.skyText,
      },
    ],
  },
  {
    slot: 'aura',
    label: 'Auras',
    badge: '50★',
    items: [
      {
        id: 'sunny-glow',
        slot: 'aura',
        label: 'Sunny Glow',
        cost: 50,
        icon: 'sun',
        tint: (t) => t.primarySoft,
        accent: (t) => t.primary,
        fg: (t) => t.primaryTextOnLight,
      },
      {
        id: 'mint-sparkle',
        slot: 'aura',
        label: 'Mint Sparkle',
        cost: 50,
        icon: 'berry',
        tint: (t) => t.successSoft,
        accent: (t) => t.success,
        fg: (t) => t.successSoftText,
      },
      {
        id: 'cloud-mist',
        slot: 'aura',
        label: 'Cloud Mist',
        cost: 50,
        icon: 'cloud',
        tint: (t) => t.skySoft,
        accent: (t) => t.skyAccent,
        fg: (t) => t.skySoftText,
      },
      {
        id: 'dream-shimmer',
        slot: 'aura',
        label: 'Dream Shimmer',
        cost: 60,
        icon: 'moon',
        tint: (t) => t.magicSoft,
        accent: (t) => t.magicAccent,
        fg: (t) => t.magicSoftText,
      },
    ],
  },
  {
    slot: 'theme',
    label: 'Themes',
    badge: '100★',
    items: [
      {
        id: 'meadow',
        slot: 'theme',
        label: 'Meadow Gold',
        cost: 0,
        icon: 'forest',
        tint: (t) => t.primarySoft,
        accent: (t) => t.primaryLip,
        fg: (t) => t.primaryText,
      },
      {
        id: 'ocean',
        slot: 'theme',
        label: 'Ocean Splash',
        cost: 100,
        icon: 'water',
        tint: (t) => t.skySoft,
        accent: (t) => t.sky,
        fg: (t) => t.skySoftText,
      },
      {
        id: 'berry',
        slot: 'theme',
        label: 'Berry Pop',
        cost: 100,
        icon: 'heart',
        tint: (t) => t.playSoft,
        accent: (t) => t.playLip,
        fg: (t) => t.playSoftText,
      },
      {
        id: 'starlight',
        slot: 'theme',
        label: 'Starlight',
        cost: 150,
        icon: 'star',
        tint: (t) => t.magicSoft,
        accent: (t) => t.magic,
        fg: (t) => t.magicSoftText,
      },
    ],
  },
] as const;

export function findWardrobeItem(slot: GearSlot, id: string): WardrobeItem | undefined {
  const tier = WARDROBE_TIERS.find((t) => t.slot === slot);
  return tier?.items.find((item) => item.id === id);
}
