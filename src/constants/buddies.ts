import type { StitchImageKey } from '@/constants/stitch-images';
import type { TrailStepDomain } from '@/engine/worldTrail';
import type { ThemePalette } from '@/theme/tokens';

export type BuddyId =
  | 'jiggy'
  | 'barnaby'
  | 'mochi'
  | 'surya'
  | 'hoppy'
  | 'gaju'
  | 'rexy'
  | 'coco'
  | 'ollie'
  | 'pip';

/** Includes legacy V1 profile IDs so existing SQLite/MMKV rows keep working cleanly. */
export type LegacyAvatarId = 'lion' | 'panda' | 'fox' | 'bunny' | 'turtle' | 'owl';
export type ExplorerAvatarId = BuddyId | LegacyAvatarId;

export type BuddySpec = {
  id: BuddyId;
  name: string;
  species: string;
  trait: string;
  cheer: string;
  stickerKey: StitchImageKey;
  accentBg: (theme: ThemePalette) => string;
  accentLip: (theme: ThemePalette) => string;
};

/**
 * Canonical 10-buddy roster from Stitch CHARACTER_BIBLE.md (100% 3D clay artwork).
 */
export const BUDDY_ROSTER: readonly BuddySpec[] = [
  {
    id: 'jiggy',
    name: 'Jiggy',
    species: 'Baby Fox',
    trait: 'Cheerful Star',
    cheer: 'Woohoo! Ready to explore!',
    stickerKey: 'stickerJiggy',
    accentBg: (t) => t.playSoft,
    accentLip: (t) => t.playLip,
  },
  {
    id: 'barnaby',
    name: 'Barnaby',
    species: 'Bear Cub',
    trait: 'Gentle Storyteller',
    cheer: 'Cozy breath, let us read together!',
    stickerKey: 'stickerBarnaby',
    accentBg: (t) => t.primarySoft,
    accentLip: (t) => t.primaryLip,
  },
  {
    id: 'mochi',
    name: 'Mochi',
    species: 'Panda Cub',
    trait: 'Bilingual Explorer',
    cheer: 'New words are fun in two languages!',
    stickerKey: 'stickerMochi',
    accentBg: (t) => t.skySoft,
    accentLip: (t) => t.skyLip,
  },
  {
    id: 'surya',
    name: 'Surya',
    species: 'Lion Cub',
    trait: 'Quest Champion',
    cheer: 'Roar! Proud of your curiosity!',
    stickerKey: 'stickerSurya',
    accentBg: (t) => t.primarySoft,
    accentLip: (t) => t.primaryLip,
  },
  {
    id: 'hoppy',
    name: 'Hoppy',
    species: 'Frog',
    trait: 'Math & Rhythm',
    cheer: 'Ribbit! Let us hop and count!',
    stickerKey: 'stickerHoppy',
    accentBg: (t) => t.successSoft,
    accentLip: (t) => t.successLip,
  },
  {
    id: 'gaju',
    name: 'Gaju',
    species: 'Baby Elephant',
    trait: 'Memory Giant',
    cheer: 'Remember this? You have got it!',
    stickerKey: 'stickerGaju',
    accentBg: (t) => t.skySoft,
    accentLip: (t) => t.sky,
  },
  {
    id: 'rexy',
    name: 'Rexy',
    species: 'Baby Dino',
    trait: 'Curiosity Scout',
    cheer: 'Ooh! What pattern did we find?',
    stickerKey: 'stickerRexy',
    accentBg: (t) => t.successSoft,
    accentLip: (t) => t.successLip,
  },
  {
    id: 'coco',
    name: 'Coco',
    species: 'Peach Bunny',
    trait: 'Phonics Buddy',
    cheer: 'Listen softly to the first sound!',
    stickerKey: 'stickerCoco',
    accentBg: (t) => t.playSoft,
    accentLip: (t) => t.play,
  },
  {
    id: 'ollie',
    name: 'Ollie',
    species: 'Baby Owl',
    trait: 'Logic & Night Sky',
    cheer: 'Hoo-hoo! Let us look closely together!',
    stickerKey: 'stickerOllie',
    accentBg: (t) => t.magicSoft,
    accentLip: (t) => t.magicLip,
  },
  {
    id: 'pip',
    name: 'Pip',
    species: 'Baby Penguin',
    trait: 'Tracing Guide',
    cheer: 'Ready, set, slide along the dots!',
    stickerKey: 'stickerPip',
    accentBg: (t) => t.skySoft,
    accentLip: (t) => t.skyLip,
  },
] as const;

const LEGACY_MAP: Record<LegacyAvatarId, BuddyId> = {
  fox: 'jiggy',
  lion: 'surya',
  panda: 'mochi',
  bunny: 'coco',
  turtle: 'rexy',
  owl: 'ollie',
};

export function normalizeBuddyId(id: ExplorerAvatarId | string | undefined): BuddyId {
  if (!id) return 'jiggy';
  if (id in LEGACY_MAP) return LEGACY_MAP[id as LegacyAvatarId];
  const found = BUDDY_ROSTER.find((b) => b.id === id);
  return found ? found.id : 'jiggy';
}

export function getBuddySpec(id: ExplorerAvatarId | string | undefined): BuddySpec {
  const normalized = normalizeBuddyId(id);
  return BUDDY_ROSTER.find((b) => b.id === normalized) ?? BUDDY_ROSTER[0];
}

/**
 * Rotates CHARACTER_BIBLE.md buddies along the Wonder Trail by activity domain.
 */
export function getTrailBuddyForDomain(domain: TrailStepDomain): BuddySpec {
  switch (domain) {
    case 'math':
    case 'counting':
      return getBuddySpec('hoppy');
    case 'phonics':
      return getBuddySpec('coco');
    case 'tracing':
      return getBuddySpec('pip');
    case 'colors':
    case 'shapes':
    default:
      return getBuddySpec('rexy');
  }
}
