import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import {
  DEFAULT_BUDDY_LOADOUT,
  type AuraId,
  type BuddyLoadout,
  type BuddyThemeId,
  type GearSlot,
  type HatId,
  type OutfitId,
} from '@/constants/wardrobe';
import type { BuddyId, ExplorerAvatarId } from '@/constants/buddies';
import { zustandMMKVStorage } from '@/db/mmkv';
import type { WorldThemeId } from '@/engine/worldTrail';
import type { SupportedLanguage } from '@/services/audio';

export type { BuddyId, ExplorerAvatarId, GearSlot, HatId, OutfitId, AuraId, BuddyThemeId, BuddyLoadout };
export type AgeBand = '2.5-4' | '4-6' | '6-9';
export type LanguageMode = 'en' | 'kn' | 'bilingual';
export type SuperpowerFocus = 'reading' | 'math' | 'logic';
export type TreatId = 'star-berry' | 'honey-cone';
export type DailyQuestId = 'math-jungle' | 'feed-berry' | 'memory-boost';

export const QUEST_REWARDS: Record<DailyQuestId, number> = {
  'math-jungle': 20,
  'feed-berry': 15,
  'memory-boost': 30,
};

export const HATCHLING_STICKERS = [
  'Rainbow Hatchling',
  'Comet Cub',
  'Cloud Puff',
  'Golden Acorn',
  'Star Fox',
  'Moon Owl',
] as const;

export const EPHEMERAL_CHILD_ID = 'guest-ephemeral';

export function getTodayDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export type StickerPlacement = {
  name: string;
  xPct: number; // 0.1..0.9
  yPct: number; // 0.12..0.85
};

export type ChildProgress = {
  ageYears: number;
  superpowerFocus: SuperpowerFocus;
  bilingualLang: SupportedLanguage;
  stars: number;
  xp: number;
  level: number;
  streakDays: number;
  lastActiveDateKey: string | null;
  petHappiness: number; // Cozy floor >= 65% (zero punitive hunger)
  petFullness: number; // Cozy floor >= 60%
  ownedTreats: Record<TreatId, number>;
  ownedHats: HatId[];
  ownedOutfits: OutfitId[];
  ownedAuras: AuraId[];
  ownedColorThemes: BuddyThemeId[];
  equippedOutfit: OutfitId;
  equippedByBuddy: Record<string, BuddyLoadout>;
  selectedWardrobeBuddy: BuddyId;
  mysteryEggsEarned: number;
  eggsHatched: number;
  stickersEarned: number;
  unlockedStickers: string[];
  placedStickers: StickerPlacement[];
  claimedStoryPages: string[];
  questDateKey: string;
  questDone: Record<DailyQuestId, boolean>;
  questClaimed: Record<DailyQuestId, boolean>;
  sessionDateKey: string;
  sessionMathFacts: number;
  sessionPhonicsSounds: number;
  currentStep: number;
  completedSteps: number[];
  claimedSafeZones: number[];
  lastHoppedStep: number;
  // Animal Compassion & per-character star progress (backward-compatible)
  starsByCharacter: Partial<Record<BuddyId, number>>;
  compassionCompleted: string[];
  careMomentsByCharacter: Partial<Record<BuddyId, number>>;
  lessonsCompletedCount: number;
};

export type ConsentFlags = {
  saveLocalProgress: boolean;
  contextualUpdates: boolean;
  adultVerifiedLocal: boolean;
  vpcCompleted: boolean;
};

export function createDefaultChildProgress(
  overrides?: Partial<Pick<ChildProgress, 'ageYears' | 'superpowerFocus' | 'bilingualLang'>>,
): ChildProgress {
  const today = getTodayDateKey();
  return {
    ageYears: overrides?.ageYears ?? 6,
    superpowerFocus: overrides?.superpowerFocus ?? 'math',
    bilingualLang: overrides?.bilingualLang ?? 'kn',
    stars: 0,
    xp: 0,
    level: 1,
    streakDays: 0,
    lastActiveDateKey: null,
    petHappiness: 80,
    petFullness: 75,
    ownedTreats: { 'star-berry': 1, 'honey-cone': 0 },
    ownedHats: ['none'],
    ownedOutfits: ['none'],
    ownedAuras: ['none'],
    ownedColorThemes: ['meadow'],
    equippedOutfit: 'none',
    equippedByBuddy: {},
    selectedWardrobeBuddy: 'jiggy',
    mysteryEggsEarned: 0,
    eggsHatched: 0,
    stickersEarned: 0,
    unlockedStickers: [],
    placedStickers: [],
    claimedStoryPages: [],
    questDateKey: today,
    questDone: { 'math-jungle': false, 'feed-berry': false, 'memory-boost': false },
    questClaimed: { 'math-jungle': false, 'feed-berry': false, 'memory-boost': false },
    sessionDateKey: today,
    sessionMathFacts: 0,
    sessionPhonicsSounds: 0,
    currentStep: 1,
    completedSteps: [],
    claimedSafeZones: [],
    lastHoppedStep: 1,
    starsByCharacter: {},
    compassionCompleted: [],
    careMomentsByCharacter: {},
    lessonsCompletedCount: 0,
  };
}

export type PendingOnboardingDraft = {
  nickname: string;
  avatar: ExplorerAvatarId;
  ageBand: AgeBand;
  ageYears: number;
  focus: SuperpowerFocus;
  languageMode?: LanguageMode;
};

export type AppState = {
  // Household-level settings
  calmFocusMode: boolean;
  zeroTimers: boolean;
  dyslexiaSpacing: boolean;
  gentleVoicePacing: boolean;
  bedtimeLimitMinutes: number; // 0 disables Sleepy Jiggy lock
  soundEnabled: boolean;
  piiSafeShare: boolean;
  selectedWorldTheme: WorldThemeId;
  languageMode: LanguageMode;

  // Active profile metadata
  activeChildId: string | null;
  activeChildNickname: string;
  activeChildAvatar: ExplorerAvatarId;
  activeChildAgeBand: AgeBand;
  onboardingCompleted: boolean;
  pendingDraft: PendingOnboardingDraft | null;

  // Strictly isolated per-child progress map
  childProgressById: Record<string, ChildProgress>;

  // Persisted curfew timer start so force-quit cannot bypass Bedtime Lock
  sessionStartedAt: number | null;
  lastVictory: {
    starsEarned: number;
    skills: string[];
    title: string;
    buddyId?: BuddyId;
    triggerCompassion?: boolean;
  } | null;

  // Unbundled opt-in consent flags (ALL default to false)
  consentFlags: ConsentFlags;

  // Non-persisted runtime hint when an offline regional TTS voice pack is missing
  missingVoiceLang: SupportedLanguage | null;

  // Settings actions
  setMissingVoiceLang: (lang: SupportedLanguage | null) => void;
  setCalmFocusMode: (enabled: boolean) => void;
  setZeroTimers: (enabled: boolean) => void;
  setDyslexiaSpacing: (enabled: boolean) => void;
  setGentleVoicePacing: (enabled: boolean) => void;
  setBedtimeLimitMinutes: (minutes: number) => void;
  setSoundEnabled: (enabled: boolean) => void;
  setPiiSafeShare: (enabled: boolean) => void;
  setSelectedWorldTheme: (theme: WorldThemeId) => void;
  setLanguageMode: (mode: LanguageMode) => void;
  setConsentFlags: (partial: Partial<ConsentFlags>) => void;

  // Profile lifecycle
  setPendingDraft: (draft: PendingOnboardingDraft | null) => void;
  completeOnboarding: (profile: {
    childId: string;
    nickname: string;
    avatar: ExplorerAvatarId;
    ageBand: AgeBand;
    ageYears: number;
    focus: SuperpowerFocus;
    languageMode?: LanguageMode;
  }) => void;
  setActiveProfile: (profile: {
    childId: string;
    nickname: string;
    avatar: ExplorerAvatarId;
    ageBand: AgeBand;
    ageYears?: number;
  }) => void;
  deleteChildProgress: (childId: string) => void;

  // Per-child actions
  setBilingualLang: (lang: SupportedLanguage) => void;
  setSuperpowerFocus: (focus: SuperpowerFocus) => void;
  ensureDailyRollover: () => void;
  startSessionIfNeeded: () => void;
  resetSessionTimer: () => void;
  clearLastVictory: () => void;

  addStars: (amount: number) => void;
  claimStoryPageBonus: (pageId: string, stars?: number) => boolean;
  recordVictory: (payload: {
    starsEarned: number;
    skills: string[];
    title: string;
    domain: 'math' | 'phonics' | 'logic' | 'boost';
    buddyId?: BuddyId;
  }) => void;
  recordCompassionQuest: (questId: string, buddyId: BuddyId) => void;
  recordBuddyCare: (buddyId: BuddyId) => void;
  feedJiggy: (
    treatId: TreatId,
    cost: number,
    happinessBoost: number,
    fullnessBoost: number,
  ) => { ok: boolean; usedOwned: boolean };
  buyOrEquipOutfit: (outfit: OutfitId, cost: number) => boolean;
  setSelectedWardrobeBuddy: (buddyId: BuddyId) => void;
  buyOrEquipGear: (
    slot: GearSlot,
    itemId: HatId | OutfitId | AuraId | BuddyThemeId,
    cost: number,
    buddyId: BuddyId,
  ) => boolean;
  togglePlaceSticker: (name: string) => void;
  markQuestDone: (id: DailyQuestId) => void;
  claimQuest: (id: DailyQuestId) => number;
  hatchMysteryEgg: () => { ok: boolean; sticker: string | null; bonusStars: number };
  awardSticker: (name: string) => void;
  completeTrailStep: (step: number) => void;
  claimSafeZone: (step: number, rewardStars: number, stickerName: string) => boolean;
  resetAllLocalSettings: () => void;
};

export function ageYearsToBand(age: number): AgeBand {
  if (age < 4) return '2.5-4';
  if (age <= 6) return '4-6';
  return '6-9';
}

export const EMPTY_CHILD_PROGRESS: ChildProgress = createDefaultChildProgress();

export function selectActiveProgress(
  state: Pick<AppState, 'activeChildId' | 'childProgressById'>,
): ChildProgress {
  if (!state.activeChildId) return EMPTY_CHILD_PROGRESS;
  return state.childProgressById[state.activeChildId] ?? EMPTY_CHILD_PROGRESS;
}

function bumpStreakOnPlay(
  p: ChildProgress,
  today: string,
): { streakDays: number; lastActiveDateKey: string } {
  if (p.lastActiveDateKey === today) {
    return { streakDays: Math.max(1, p.streakDays), lastActiveDateKey: today };
  }
  // Zero streak-loss guilt: increments gently once per calendar day played, never resets to 0.
  return { streakDays: p.streakDays + 1, lastActiveDateKey: today };
}

function rolloverProgress(p: ChildProgress, today: string): ChildProgress {
  let next = p;
  if (p.questDateKey !== today) {
    next = {
      ...next,
      questDateKey: today,
      questDone: { 'math-jungle': false, 'feed-berry': false, 'memory-boost': false },
      questClaimed: { 'math-jungle': false, 'feed-berry': false, 'memory-boost': false },
    };
  }
  if (next.sessionDateKey !== today) {
    next = {
      ...next,
      sessionDateKey: today,
      sessionMathFacts: 0,
      sessionPhonicsSounds: 0,
    };
  }
  return next;
}

const DEFAULT_HOUSEHOLD_STATE = {
  calmFocusMode: false,
  zeroTimers: false,
  dyslexiaSpacing: false,
  gentleVoicePacing: false,
  bedtimeLimitMinutes: 20,
  soundEnabled: true,
  piiSafeShare: true,
  selectedWorldTheme: 'forest' as WorldThemeId,
  languageMode: 'bilingual' as LanguageMode,

  activeChildId: null as string | null,
  activeChildNickname: 'Little Explorer',
  activeChildAvatar: 'surya' as ExplorerAvatarId,
  activeChildAgeBand: '4-6' as AgeBand,
  onboardingCompleted: false,
  pendingDraft: null as PendingOnboardingDraft | null,

  childProgressById: {} as Record<string, ChildProgress>,

  sessionStartedAt: null as number | null,
  lastVictory: null as AppState['lastVictory'],
  missingVoiceLang: null as SupportedLanguage | null,

  consentFlags: {
    saveLocalProgress: false,
    contextualUpdates: false,
    adultVerifiedLocal: false,
    vpcCompleted: false,
  } as ConsentFlags,
};

function updateChild(
  s: AppState,
  updater: (progress: ChildProgress) => ChildProgress,
): Partial<AppState> {
  const cid = s.activeChildId;
  if (!cid) return {};
  const today = getTodayDateKey();
  const base = rolloverProgress(
    s.childProgressById[cid] ?? createDefaultChildProgress(),
    today,
  );
  const next = updater(base);
  if (next === base) return {};
  return {
    childProgressById: {
      ...s.childProgressById,
      [cid]: next,
    },
  };
}

export const STORE_STORAGE_KEY = 'jignyakids-app-store-v3';

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      ...DEFAULT_HOUSEHOLD_STATE,

      setMissingVoiceLang: (missingVoiceLang) => set({ missingVoiceLang }),
      setCalmFocusMode: (enabled) => set({ calmFocusMode: enabled }),
      setZeroTimers: (enabled) => set({ zeroTimers: enabled }),
      setDyslexiaSpacing: (enabled) => set({ dyslexiaSpacing: enabled }),
      setGentleVoicePacing: (enabled) => set({ gentleVoicePacing: enabled }),
      setBedtimeLimitMinutes: (minutes) =>
        set({ bedtimeLimitMinutes: Math.max(0, Math.round(minutes)) }),
      setSoundEnabled: (enabled) => set({ soundEnabled: enabled }),
      setPiiSafeShare: (enabled) => set({ piiSafeShare: enabled }),
      setSelectedWorldTheme: (selectedWorldTheme) => set({ selectedWorldTheme }),
      setLanguageMode: (languageMode) =>
        set((s) => {
          const nextLang: SupportedLanguage = languageMode === 'en' ? 'en' : 'kn';
          return {
            languageMode,
            ...updateChild(s, (p) => ({ ...p, bilingualLang: nextLang })),
          };
        }),
      setConsentFlags: (partial) =>
        set((s) => ({ consentFlags: { ...s.consentFlags, ...partial } })),

      setPendingDraft: (draft) => set({ pendingDraft: draft }),

      completeOnboarding: ({
        childId,
        nickname,
        avatar,
        ageBand,
        ageYears,
        focus,
        languageMode,
      }) =>
        set((s) => {
          const effectiveMode = languageMode ?? s.languageMode ?? 'bilingual';
          const bilingualLang: SupportedLanguage = effectiveMode === 'en' ? 'en' : 'kn';
          const existing = s.childProgressById[childId];
          const progress = existing
            ? { ...existing, ageYears, superpowerFocus: focus, bilingualLang }
            : createDefaultChildProgress({ ageYears, superpowerFocus: focus, bilingualLang });
          return {
            languageMode: effectiveMode,
            activeChildId: childId,
            activeChildNickname: nickname.trim() || 'Little Explorer',
            activeChildAvatar: avatar,
            activeChildAgeBand: ageBand,
            onboardingCompleted: true,
            pendingDraft: null,
            sessionStartedAt: s.sessionStartedAt ?? Date.now(),
            childProgressById: {
              ...s.childProgressById,
              [childId]: progress,
            },
          };
        }),

      setActiveProfile: ({ childId, nickname, avatar, ageBand, ageYears }) =>
        set((s) => {
          const today = getTodayDateKey();
          const current = s.childProgressById[childId];
          const derivedAge =
            ageYears ??
            current?.ageYears ??
            (ageBand === '2.5-4' ? 3 : ageBand === '6-9' ? 8 : 5);
          const progress = rolloverProgress(
            current ?? createDefaultChildProgress({ ageYears: derivedAge }),
            today,
          );
          return {
            activeChildId: childId,
            activeChildNickname: nickname.trim() || 'Little Explorer',
            activeChildAvatar: avatar,
            activeChildAgeBand: ageBand,
            lastVictory: null,
            childProgressById: {
              ...s.childProgressById,
              [childId]: ageYears ? { ...progress, ageYears } : progress,
            },
          };
        }),

      deleteChildProgress: (childId) =>
        set((s) => {
          const rest = { ...s.childProgressById };
          delete rest[childId];
          const isDeletingActive = s.activeChildId === childId;
          return {
            childProgressById: rest,
            ...(isDeletingActive
              ? {
                  activeChildId: null,
                  activeChildNickname: 'Little Explorer',
                  lastVictory: null,
                }
              : {}),
          };
        }),

      setBilingualLang: (lang) =>
        set((s) => updateChild(s, (p) => ({ ...p, bilingualLang: lang }))),

      setSuperpowerFocus: (focus) =>
        set((s) => updateChild(s, (p) => ({ ...p, superpowerFocus: focus }))),

      ensureDailyRollover: () => set((s) => updateChild(s, (p) => p)),

      startSessionIfNeeded: () =>
        set((s) => (s.sessionStartedAt === null ? { sessionStartedAt: Date.now() } : s)),

      resetSessionTimer: () => set({ sessionStartedAt: Date.now() }),
      clearLastVictory: () => set({ lastVictory: null }),

      addStars: (amount) =>
        set((s) =>
          updateChild(s, (p) => {
            const nextStars = Math.max(0, p.stars + amount);
            const nextXp = p.xp + Math.max(0, amount);
            const levelUps = Math.floor(nextXp / 100);
            return {
              ...p,
              stars: nextStars,
              xp: nextXp % 100,
              level: p.level + levelUps,
            };
          }),
        ),

      claimStoryPageBonus: (pageId, stars = 5) => {
        const s = get();
        const p = selectActiveProgress(s);
        if (p.claimedStoryPages.includes(pageId)) return false;
        set((state) =>
          updateChild(state, (cur) => {
            if (cur.claimedStoryPages.includes(pageId)) return cur;
            const nextXp = cur.xp + stars;
            const buddyId: BuddyId = cur.selectedWardrobeBuddy ?? 'jiggy';
            const prevByChar = cur.starsByCharacter ?? {};
            return {
              ...cur,
              stars: cur.stars + stars,
              starsByCharacter: {
                ...prevByChar,
                [buddyId]: (prevByChar[buddyId] ?? 0) + stars,
              },
              xp: nextXp % 100,
              level: cur.level + Math.floor(nextXp / 100),
              claimedStoryPages: [...cur.claimedStoryPages, pageId],
            };
          }),
        );
        return true;
      },

      recordVictory: ({ starsEarned, skills, title, domain, buddyId }) =>
        set((s) => {
          const today = getTodayDateKey();
          const defaultBuddy: BuddyId =
            domain === 'math'
              ? 'hoppy'
              : domain === 'phonics'
                ? 'coco'
                : domain === 'logic'
                  ? 'ollie'
                  : 'gaju';
          const resolvedBuddy: BuddyId = buddyId ?? defaultBuddy;
          let triggerCompassion = false;
          const patch = updateChild(s, (p) => {
            const nextXp = p.xp + Math.max(20, Math.round(starsEarned * 0.8));
            const levelUps = Math.floor(nextXp / 100);
            const nextQuestDone = { ...p.questDone };
            if (domain === 'math') nextQuestDone['math-jungle'] = true;
            if (domain === 'boost') nextQuestDone['memory-boost'] = true;
            const streak = bumpStreakOnPlay(p, today);
            const prevByChar = p.starsByCharacter ?? {};
            const nextLessonsCount = (p.lessonsCompletedCount ?? 0) + 1;
            triggerCompassion = nextLessonsCount % 3 === 0;
            return {
              ...p,
              ...streak,
              stars: p.stars + starsEarned,
              starsByCharacter: {
                ...prevByChar,
                [resolvedBuddy]: (prevByChar[resolvedBuddy] ?? 0) + starsEarned,
              },
              lessonsCompletedCount: nextLessonsCount,
              xp: nextXp % 100,
              level: p.level + levelUps,
              sessionMathFacts:
                domain === 'math' || domain === 'boost'
                  ? p.sessionMathFacts + Math.max(1, skills.length)
                  : p.sessionMathFacts,
              sessionPhonicsSounds:
                domain === 'phonics'
                  ? p.sessionPhonicsSounds + Math.max(1, skills.length)
                  : p.sessionPhonicsSounds,
              questDone: nextQuestDone,
            };
          });
          return {
            ...patch,
            lastVictory: {
              starsEarned,
              skills,
              title,
              buddyId: resolvedBuddy,
              triggerCompassion,
            },
          };
        }),

      recordCompassionQuest: (questId, buddyId) =>
        set((s) =>
          updateChild(s, (cur) => {
            const prevCompleted = Array.isArray(cur.compassionCompleted)
              ? cur.compassionCompleted
              : [];
            const alreadyDone = prevCompleted.includes(questId);
            const prevByChar = cur.starsByCharacter ?? {};
            return {
              ...cur,
              stars: alreadyDone ? cur.stars : cur.stars + 5,
              starsByCharacter: alreadyDone
                ? prevByChar
                : {
                    ...prevByChar,
                    [buddyId]: (prevByChar[buddyId] ?? 0) + 5,
                  },
              compassionCompleted: alreadyDone
                ? prevCompleted
                : [...prevCompleted, questId],
            };
          }),
        ),

      recordBuddyCare: (buddyId) =>
        set((s) =>
          updateChild(s, (cur) => {
            const prevCare = cur.careMomentsByCharacter ?? {};
            return {
              ...cur,
              petHappiness: Math.min(100, cur.petHappiness + 5),
              careMomentsByCharacter: {
                ...prevCare,
                [buddyId]: (prevCare[buddyId] ?? 0) + 1,
              },
            };
          }),
        ),

      feedJiggy: (treatId, cost, happinessBoost, fullnessBoost) => {
        const s = get();
        const p = selectActiveProgress(s);
        const hasOwned = p.ownedTreats[treatId] > 0;
        if (!hasOwned && p.stars < cost) {
          return { ok: false, usedOwned: false };
        }
        set((state) =>
          updateChild(state, (cur) => ({
            ...cur,
            stars: hasOwned ? cur.stars : Math.max(0, cur.stars - cost),
            ownedTreats: hasOwned
              ? {
                  ...cur.ownedTreats,
                  [treatId]: Math.max(0, cur.ownedTreats[treatId] - 1),
                }
              : cur.ownedTreats,
            petHappiness: Math.min(100, cur.petHappiness + happinessBoost),
            petFullness: Math.min(100, cur.petFullness + fullnessBoost),
            questDone: { ...cur.questDone, 'feed-berry': true },
          })),
        );
        return { ok: true, usedOwned: hasOwned };
      },

      buyOrEquipOutfit: (outfit, cost) => {
        const s = get();
        const p = selectActiveProgress(s);
        if (p.ownedOutfits.includes(outfit)) {
          set((state) => updateChild(state, (cur) => ({ ...cur, equippedOutfit: outfit })));
          return true;
        }
        if (p.stars < cost) return false;
        set((state) =>
          updateChild(state, (cur) => ({
            ...cur,
            stars: Math.max(0, cur.stars - cost),
            ownedOutfits: [...cur.ownedOutfits, outfit],
            equippedOutfit: outfit,
          })),
        );
        return true;
      },

      setSelectedWardrobeBuddy: (buddyId) =>
        set((s) => updateChild(s, (cur) => ({ ...cur, selectedWardrobeBuddy: buddyId }))),

      buyOrEquipGear: (slot, itemId, cost, buddyId) => {
        const s = get();
        const p = selectActiveProgress(s);
        const ownedList =
          slot === 'hat'
            ? (p.ownedHats ?? ['none'])
            : slot === 'outfit'
              ? (p.ownedOutfits ?? ['none'])
              : slot === 'aura'
                ? (p.ownedAuras ?? ['none'])
                : (p.ownedColorThemes ?? ['meadow']);

        const isOwned = (ownedList as string[]).includes(itemId) || cost === 0;
        if (!isOwned && p.stars < cost) return false;

        set((state) =>
          updateChild(state, (cur) => {
            const existingLoadout = cur.equippedByBuddy?.[buddyId] ?? DEFAULT_BUDDY_LOADOUT;
            const nextLoadout: BuddyLoadout = {
              ...existingLoadout,
              [slot]: itemId,
            };
            const nextStars = isOwned ? cur.stars : Math.max(0, cur.stars - cost);
            return {
              ...cur,
              stars: nextStars,
              ownedHats:
                slot === 'hat' && !cur.ownedHats.includes(itemId as HatId)
                  ? [...cur.ownedHats, itemId as HatId]
                  : cur.ownedHats,
              ownedOutfits:
                slot === 'outfit' && !cur.ownedOutfits.includes(itemId as OutfitId)
                  ? [...cur.ownedOutfits, itemId as OutfitId]
                  : cur.ownedOutfits,
              ownedAuras:
                slot === 'aura' && !cur.ownedAuras.includes(itemId as AuraId)
                  ? [...cur.ownedAuras, itemId as AuraId]
                  : cur.ownedAuras,
              ownedColorThemes:
                slot === 'theme' && !cur.ownedColorThemes.includes(itemId as BuddyThemeId)
                  ? [...cur.ownedColorThemes, itemId as BuddyThemeId]
                  : cur.ownedColorThemes,
              equippedOutfit: slot === 'outfit' ? (itemId as OutfitId) : cur.equippedOutfit,
              equippedByBuddy: {
                ...cur.equippedByBuddy,
                [buddyId]: nextLoadout,
              },
            };
          }),
        );
        return true;
      },

      togglePlaceSticker: (name) =>
        set((s) =>
          updateChild(s, (cur) => {
            const exists = cur.placedStickers.some((st) => st.name === name);
            if (exists) {
              return {
                ...cur,
                placedStickers: cur.placedStickers.filter((st) => st.name !== name),
              };
            }
            const slots = [
              { xPct: 0.14, yPct: 0.2 },
              { xPct: 0.84, yPct: 0.22 },
              { xPct: 0.16, yPct: 0.56 },
              { xPct: 0.84, yPct: 0.58 },
              { xPct: 0.5, yPct: 0.16 },
            ];
            const slot = slots[cur.placedStickers.length % slots.length];
            return {
              ...cur,
              placedStickers: [...cur.placedStickers, { name, ...slot }],
            };
          }),
        ),

      markQuestDone: (id) =>
        set((s) =>
          updateChild(s, (cur) => ({
            ...cur,
            questDone: { ...cur.questDone, [id]: true },
          })),
        ),

      claimQuest: (id) => {
        const s = get();
        const p = selectActiveProgress(s);
        if (!p.questDone[id] || p.questClaimed[id]) return 0;
        const reward = QUEST_REWARDS[id];
        set((state) =>
          updateChild(state, (cur) => {
            if (!cur.questDone[id] || cur.questClaimed[id]) return cur;
            return {
              ...cur,
              stars: cur.stars + reward,
              questClaimed: { ...cur.questClaimed, [id]: true },
            };
          }),
        );
        return reward;
      },

      hatchMysteryEgg: () => {
        const s = get();
        const p = selectActiveProgress(s);
        const allDone =
          p.questDone['math-jungle'] &&
          p.questDone['feed-berry'] &&
          p.questDone['memory-boost'];
        if (!allDone) return { ok: false, sticker: null, bonusStars: 0 };

        // Auto-claim any unclaimed quest rewards so kids NEVER lose earned stars!
        const unclaimedBonus = (['math-jungle', 'feed-berry', 'memory-boost'] as DailyQuestId[])
          .filter((id) => !p.questClaimed[id])
          .reduce((sum, id) => sum + QUEST_REWARDS[id], 0);
        const totalBonus = 50 + unclaimedBonus;

        const nextSticker =
          HATCHLING_STICKERS[p.eggsHatched % HATCHLING_STICKERS.length];

        set((state) =>
          updateChild(state, (cur) => {
            const unlocked = cur.unlockedStickers.includes(nextSticker)
              ? cur.unlockedStickers
              : [...cur.unlockedStickers, nextSticker];
            return {
              ...cur,
              eggsHatched: cur.eggsHatched + 1,
              mysteryEggsEarned: cur.mysteryEggsEarned + 1,
              stars: cur.stars + totalBonus,
              stickersEarned: unlocked.length,
              unlockedStickers: unlocked,
              questDone: {
                'math-jungle': false,
                'feed-berry': false,
                'memory-boost': false,
              },
              questClaimed: {
                'math-jungle': false,
                'feed-berry': false,
                'memory-boost': false,
              },
            };
          }),
        );
        return { ok: true, sticker: nextSticker, bonusStars: totalBonus };
      },

      awardSticker: (name) =>
        set((s) =>
          updateChild(s, (cur) => {
            if (cur.unlockedStickers.includes(name)) return cur;
            const next = [...cur.unlockedStickers, name];
            return {
              ...cur,
              stickersEarned: next.length,
              unlockedStickers: next,
            };
          }),
        ),

      completeTrailStep: (step) =>
        set((s) =>
          updateChild(s, (cur) => {
            const safeStep = Math.max(1, Math.floor(step));
            const curCompleted = Array.isArray(cur.completedSteps) ? cur.completedSteps : [];
            const completed = curCompleted.includes(safeStep)
              ? curCompleted
              : [...curCompleted, safeStep];
            const nextCurrent = Math.max(cur.currentStep ?? 1, safeStep + 1);
            return {
              ...cur,
              completedSteps: completed,
              currentStep: nextCurrent,
              lastHoppedStep: safeStep,
            };
          }),
        ),

      claimSafeZone: (step, rewardStars, stickerName) => {
        const s = get();
        const p = selectActiveProgress(s);
        const pClaimed = Array.isArray(p.claimedSafeZones) ? p.claimedSafeZones : [];
        const pCurrent = p.currentStep ?? 1;
        if (pClaimed.includes(step) || step > pCurrent) return false;
        set((state) =>
          updateChild(state, (cur) => {
            const curClaimed = Array.isArray(cur.claimedSafeZones) ? cur.claimedSafeZones : [];
            if (curClaimed.includes(step)) return cur;
            const curStickers = Array.isArray(cur.unlockedStickers) ? cur.unlockedStickers : [];
            const unlocked = curStickers.includes(stickerName)
              ? curStickers
              : [...curStickers, stickerName];
            const nextXp = cur.xp + Math.round(rewardStars * 0.6);
            const buddyId: BuddyId = cur.selectedWardrobeBuddy ?? 'jiggy';
            const prevByChar = cur.starsByCharacter ?? {};
            return {
              ...cur,
              stars: cur.stars + rewardStars,
              starsByCharacter: {
                ...prevByChar,
                [buddyId]: (prevByChar[buddyId] ?? 0) + rewardStars,
              },
              xp: nextXp % 100,
              level: cur.level + Math.floor(nextXp / 100),
              claimedSafeZones: [...curClaimed, step],
              unlockedStickers: unlocked,
              stickersEarned: unlocked.length,
            };
          }),
        );
        return true;
      },

      resetAllLocalSettings: () => {
        zustandMMKVStorage.removeItem(STORE_STORAGE_KEY);
        set({ ...DEFAULT_HOUSEHOLD_STATE });
      },
    }),
    {
      name: STORE_STORAGE_KEY,
      storage: createJSONStorage(() => zustandMMKVStorage),
      merge: (persistedState, currentState) => {
        const incoming = (persistedState as Partial<AppState> | undefined) ?? {};
        const mergedProgress: Record<string, ChildProgress> = {};
        const rawMap = incoming.childProgressById ?? {};
        for (const [id, entry] of Object.entries(rawMap)) {
          mergedProgress[id] = {
            ...createDefaultChildProgress(),
            ...entry,
            ownedHats: Array.isArray(entry?.ownedHats) ? entry.ownedHats : ['none'],
            ownedAuras: Array.isArray(entry?.ownedAuras) ? entry.ownedAuras : ['none'],
            ownedColorThemes: Array.isArray(entry?.ownedColorThemes)
              ? entry.ownedColorThemes
              : ['meadow'],
            equippedByBuddy:
              entry?.equippedByBuddy && typeof entry.equippedByBuddy === 'object'
                ? entry.equippedByBuddy
                : {},
            selectedWardrobeBuddy: entry?.selectedWardrobeBuddy ?? 'jiggy',
            completedSteps: Array.isArray(entry?.completedSteps) ? entry.completedSteps : [],
            claimedSafeZones: Array.isArray(entry?.claimedSafeZones) ? entry.claimedSafeZones : [],
            currentStep:
              typeof entry?.currentStep === 'number' && Number.isFinite(entry.currentStep)
                ? Math.max(1, Math.floor(entry.currentStep))
                : 1,
            lastHoppedStep:
              typeof entry?.lastHoppedStep === 'number' && Number.isFinite(entry.lastHoppedStep)
                ? Math.max(1, Math.floor(entry.lastHoppedStep))
                : 1,
            starsByCharacter:
              entry?.starsByCharacter && typeof entry.starsByCharacter === 'object'
                ? entry.starsByCharacter
                : {},
            compassionCompleted: Array.isArray(entry?.compassionCompleted)
              ? entry.compassionCompleted
              : [],
            careMomentsByCharacter:
              entry?.careMomentsByCharacter && typeof entry.careMomentsByCharacter === 'object'
                ? entry.careMomentsByCharacter
                : {},
            lessonsCompletedCount:
              typeof entry?.lessonsCompletedCount === 'number' &&
              Number.isFinite(entry.lessonsCompletedCount)
                ? Math.max(0, Math.floor(entry.lessonsCompletedCount))
                : 0,
          };
        }
        return {
          ...currentState,
          ...incoming,
          languageMode:
            incoming.languageMode === 'en' ||
            incoming.languageMode === 'kn' ||
            incoming.languageMode === 'bilingual'
              ? incoming.languageMode
              : 'bilingual',
          selectedWorldTheme:
            incoming.selectedWorldTheme === 'cowboy' || incoming.selectedWorldTheme === 'forest'
              ? incoming.selectedWorldTheme
              : 'forest',
          childProgressById: mergedProgress,
        };
      },
      partialize: (state) => {
        const base = {
          calmFocusMode: state.calmFocusMode,
          zeroTimers: state.zeroTimers,
          dyslexiaSpacing: state.dyslexiaSpacing,
          gentleVoicePacing: state.gentleVoicePacing,
          bedtimeLimitMinutes: state.bedtimeLimitMinutes,
          soundEnabled: state.soundEnabled,
          piiSafeShare: state.piiSafeShare,
          selectedWorldTheme: state.selectedWorldTheme,
          languageMode: state.languageMode,
          sessionStartedAt: state.sessionStartedAt,
          consentFlags: state.consentFlags,
        };
        // Only persist child profile/progress data when local-progress consent is ON.
        if (!state.consentFlags.saveLocalProgress) {
          return base;
        }
        return {
          ...base,
          activeChildId: state.activeChildId,
          activeChildNickname: state.activeChildNickname,
          activeChildAvatar: state.activeChildAvatar,
          activeChildAgeBand: state.activeChildAgeBand,
          onboardingCompleted: state.onboardingCompleted,
          childProgressById: state.childProgressById,
        };
      },
    },
  ),
);
