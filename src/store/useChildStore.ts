import { useReducedMotion } from 'react-native-reanimated';

import type { CharacterId } from '@/characters/characterConfig';
import { selectActiveProgress, useAppStore } from '@/store/useAppStore';

/**
 * Earned customization tiers (100% play-earned with Learning Stars):
 * 10 = Hats, 25 = Outfits/Capes, 50 = Auras/Props, 100 = Color Themes.
 * Zero random mystery crates, zero countdown timers, and zero paid unlocks.
 */
export const EARNED_CUSTOMIZATION_TIERS = {
  hat: 10,
  outfit: 25,
  aura: 50,
  theme: 100,
} as const;

/**
 * Single-source-of-truth selector facade over the MMKV-persisted useAppStore.
 * Keeps Parent Dashboard JSON export, per-child wipe, and Bedtime Lock synced.
 */
export const useChildStore = useAppStore;

/**
 * Effective Calm Focus state: true whenever parent toggled Calm Focus OR
 * the OS Reduced Motion accessibility preference is active.
 */
export function useEffectiveCalmFocus(): boolean {
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const systemReduced = useReducedMotion();
  return calmFocusMode || Boolean(systemReduced);
}

/**
 * Returns Learning Stars earned with a specific buddy (used to unlock
 * the 10-star "Real Friend" wildlife photo card).
 */
export function useActiveCharacterStars(characterId: CharacterId): number {
  const progress = useAppStore(selectActiveProgress);
  return progress.starsByCharacter?.[characterId] ?? 0;
}
