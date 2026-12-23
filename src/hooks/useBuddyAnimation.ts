import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
  getCharacterConfig,
  type BuddyAnimState,
  type CharacterId,
} from '@/characters/characterConfig';

const ONE_SHOT_MS: Partial<Record<BuddyAnimState, number>> = {
  tap_react: 800,
  hint: 1600,
  victory: 1900,
  head_pat: 1750,
  belly_tickle: 1550,
  ear_wiggle: 1050,
  foot_hop: 1150,
  tail_wag: 1250,
  eat_treat: 1850,
  dance_spin: 2000,
};

export interface UseBuddyAnimationOptions {
  calmFocus?: boolean;
  bedtimeMode?: boolean;
}

/**
 * State controller for buddy animation transitions (core + Talking-Tom states):
 * - Resolves default idle ('sleepy_calm' in bedtime or Calm Focus for calm anchors).
 * - Prevents hint from interrupting active victory/dance celebrations.
 * - Falls back automatically to idle even when rendered with 2D fallback.
 */
export function useBuddyAnimation(
  characterId: CharacterId,
  options?: UseBuddyAnimationOptions,
) {
  const config = useMemo(() => getCharacterConfig(characterId), [characterId]);
  const calmFocus = Boolean(options?.calmFocus);
  const bedtimeMode = Boolean(options?.bedtimeMode);

  const defaultIdle: BuddyAnimState =
    bedtimeMode || (calmFocus && config.calmFocusOverride.defaultSleepyIdle)
      ? 'sleepy_calm'
      : 'idle';

  const [overrideState, setOverrideState] = useState<BuddyAnimState | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentRef = useRef<BuddyAnimState>(defaultIdle);

  const clearFallbackTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearFallbackTimer();
    };
  }, [clearFallbackTimer]);

  const current: BuddyAnimState = overrideState ?? defaultIdle;

  useEffect(() => {
    currentRef.current = current;
  }, [current]);

  const handleAnimationEnd = useCallback(
    (endedState?: BuddyAnimState) => {
      if (endedState && currentRef.current !== endedState) return;
      clearFallbackTimer();
      currentRef.current = defaultIdle;
      setOverrideState(null);
    },
    [clearFallbackTimer, defaultIdle],
  );

  const play = useCallback(
    (next: BuddyAnimState): boolean => {
      // Hints never interrupt an active celebration. currentRef is updated synchronously
      // below so back-to-back play('victory'); play('hint') in one tick is ordered correctly.
      if (next === 'hint' && (currentRef.current === 'victory' || currentRef.current === 'dance_spin')) {
        return false;
      }
      if (next === defaultIdle) {
        clearFallbackTimer();
        setOverrideState(null);
        currentRef.current = defaultIdle;
        return true;
      }

      clearFallbackTimer();
      setOverrideState(next);
      currentRef.current = next;

      const baseMs = ONE_SHOT_MS[next];
      if (baseMs !== undefined) {
        const adjustedMs = calmFocus ? baseMs * 2 + 100 : baseMs + 100;
        timerRef.current = setTimeout(() => {
          setOverrideState((prev) => (prev === next ? null : prev));
          timerRef.current = null;
        }, adjustedMs);
      }
      return true;
    },
    [calmFocus, clearFallbackTimer, defaultIdle],
  );

  const reset = useCallback(() => {
    clearFallbackTimer();
    setOverrideState(null);
    currentRef.current = defaultIdle;
  }, [clearFallbackTimer, defaultIdle]);

  const playTapReaction = useCallback(() => {
    if (currentRef.current === 'victory') return;
    play('tap_react');
  }, [play]);

  const isPlaying = overrideState !== null && overrideState !== defaultIdle;

  return {
    current,
    isPlaying,
    defaultIdle,
    play,
    playTapReaction,
    handleAnimationEnd,
    reset,
  };
}
