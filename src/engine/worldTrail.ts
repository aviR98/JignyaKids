import type { SuperpowerFocus } from '@/store/useAppStore';

export type WorldThemeId = 'cowboy' | 'forest';

export type SafeZoneTier = 'camp' | 'village' | 'town';

export type SafeZoneInfo = {
  step: number;
  tier: SafeZoneTier;
  interval: number;
  title: string;
  rewardStars: number;
  stickerName: string;
};

export type TrailStepDomain =
  | 'math'
  | 'phonics'
  | 'counting'
  | 'colors'
  | 'shapes'
  | 'tracing';

/**
 * Returns the Safe Zone milestone interval for a given step:
 * - Steps 1..100: every 10th step (10, 20, ..., 100) — cozy camps
 * - Steps 101..250: every 15th step (115, 130, 145, ...) — frontier villages
 * - Steps 251+: every 25th step (275, 300, 325, ...) — grand towns / sanctuaries
 */
export function getSafeZoneInterval(step: number): number {
  const s = Number.isFinite(step) ? Math.max(1, Math.floor(step)) : 1;
  if (s <= 100) return 10;
  if (s <= 250) return 15;
  return 25;
}

export function isSafeZoneStep(step: number): boolean {
  if (!Number.isFinite(step) || step < 10) return false;
  const s = Math.floor(step);
  if (s <= 100) return s % 10 === 0;
  if (s <= 250) return (s - 100) % 15 === 0;
  return (s - 250) % 25 === 0;
}

export function getNextSafeZoneStep(currentStep: number): number {
  const s = Number.isFinite(currentStep) ? Math.max(1, Math.floor(currentStep)) : 1;
  if (s < 100) return Math.ceil((s + 1) / 10) * 10;
  if (s === 100) return 115;
  if (s < 250) {
    const offset = s - 100;
    const next = 100 + Math.ceil((offset + 1) / 15) * 15;
    return next <= 250 ? next : 275;
  }
  const offset = s - 250;
  return 250 + Math.ceil((offset + 1) / 25) * 25;
}

export function getSafeZoneInfo(
  step: number,
  worldTheme: WorldThemeId,
): SafeZoneInfo | null {
  if (!isSafeZoneStep(step)) return null;
  const s = Math.floor(step);
  const interval = getSafeZoneInterval(s);

  if (s <= 100) {
    return {
      step: s,
      tier: 'camp',
      interval,
      title:
        worldTheme === 'cowboy'
          ? `Campfire Outpost ${s / 10}`
          : `Mossy Glade ${s / 10}`,
      rewardStars: 25,
      stickerName:
        worldTheme === 'cowboy' ? `Trail Badge ${s}` : `Leaf Badge ${s}`,
    };
  }

  if (s <= 250) {
    const num = Math.floor((s - 100) / 15);
    return {
      step: s,
      tier: 'village',
      interval,
      title:
        worldTheme === 'cowboy'
          ? `Frontier Village ${num}`
          : `Treehouse Village ${num}`,
      rewardStars: 45,
      stickerName:
        worldTheme === 'cowboy' ? `Sheriff Star ${s}` : `Acorn Crest ${s}`,
    };
  }

  const num = Math.floor((s - 250) / 25);
  return {
    step: s,
    tier: 'town',
    interval,
    title:
      worldTheme === 'cowboy'
        ? `Canyon Town ${num}`
        : `Elder Sanctuary ${num}`,
    rewardStars: 75,
    stickerName:
      worldTheme === 'cowboy' ? `Golden Horseshoe ${s}` : `Ancient Oak ${s}`,
  };
}

/**
 * Generates a windowed list of step numbers [1..endStep] so the winding trail
 * grows infinitely beyond step 100 without pre-allocating thousands of rows.
 */
export function buildTrailSteps(
  currentStep: number,
  bufferAhead: number = 30,
  minLength: number = 120,
): number[] {
  const safeCurrent = Number.isFinite(currentStep)
    ? Math.max(1, Math.floor(currentStep))
    : 1;
  const end = Math.max(minLength, safeCurrent + Math.max(10, Math.floor(bufferAhead)));
  return Array.from({ length: end }, (_, i) => i + 1);
}

/**
 * Smooth Candy Crush-style S-curve horizontal offset in [-1, 1].
 */
export function getStepCurveOffset(step: number): number {
  return Number(Math.sin(((step - 1) * Math.PI) / 3).toFixed(3));
}

/**
 * Cycles Math, English Phonics, Kannada-localized colors/shapes, counting, and tracing
 * while gently favoring the child's chosen Superpower Focus.
 */
export function getStepDomain(
  step: number,
  focus: SuperpowerFocus = 'math',
): TrailStepDomain {
  const idx = Math.max(0, Math.floor(step) - 1);
  const rotation: TrailStepDomain[] =
    focus === 'reading'
      ? ['phonics', 'tracing', 'colors', 'math', 'phonics', 'shapes']
      : focus === 'logic'
        ? ['shapes', 'colors', 'counting', 'math', 'phonics', 'tracing']
        : ['math', 'counting', 'phonics', 'colors', 'shapes', 'tracing'];
  return rotation[idx % rotation.length];
}
