import {
  computeNextSM2,
  createInitialMastery,
  gradeFromOutcome,
  type MasteryDomain,
  type MasteryRecord,
} from '@/engine/srsEngine';
import type { AgeBand, ExplorerAvatarId } from '@/store/useAppStore';

export type ChildProfileRow = {
  id: string;
  nickname: string;
  avatarId: ExplorerAvatarId;
  ageBand: AgeBand;
  createdAt: number;
  mysteryEggs: number;
  stickersCount: number;
};

export type LessonStateRow = {
  childId: string;
  lessonId: string;
  status: 'not_started' | 'in_progress' | 'completed';
  bestScore: number;
  attempts: number;
  updatedAt: number;
};

const KEYS = {
  profiles: 'jignyakids-web-profiles',
  mastery: 'jignyakids-web-mastery',
  lessons: 'jignyakids-web-lessons',
} as const;

const memory = new Map<string, string>();
let lastStorageError: string | null = null;

export function getLastWebStorageError(): string | null {
  return lastStorageError;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw =
      typeof window !== 'undefined' && window.localStorage
        ? window.localStorage.getItem(key)
        : memory.get(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  const serialized = JSON.stringify(value);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, serialized);
      lastStorageError = null;
      return;
    }
  } catch (err) {
    lastStorageError =
      err instanceof Error ? err.message : 'Browser storage is full or blocked.';
    memory.set(key, serialized);
    throw new Error(
      'Browser storage is full or unavailable. Progress could not be saved permanently.',
    );
  }
  memory.set(key, serialized);
}

function makeUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `jk-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}

export async function ensureLocalDatabaseReady(): Promise<void> {
  // No-op on static web export.
}

export async function createChildProfile(input: {
  id?: string;
  nickname: string;
  avatarId: ExplorerAvatarId;
  ageBand: AgeBand;
}): Promise<ChildProfileRow> {
  const profile: ChildProfileRow = {
    id: input.id ?? makeUuid(),
    nickname: input.nickname.trim() || 'Little Explorer',
    avatarId: input.avatarId,
    ageBand: input.ageBand,
    createdAt: Date.now(),
    mysteryEggs: 0,
    stickersCount: 0,
  };
  const profiles = readJson<ChildProfileRow[]>(KEYS.profiles, []).filter(
    (p) => p.id !== profile.id,
  );
  writeJson(KEYS.profiles, [profile, ...profiles]);
  return profile;
}

export async function updateChildProfileCounters(
  childId: string,
  mysteryEggs: number,
  stickersCount: number,
): Promise<void> {
  const profiles = readJson<ChildProfileRow[]>(KEYS.profiles, []);
  const next = profiles.map((p) =>
    p.id === childId ? { ...p, mysteryEggs, stickersCount } : p,
  );
  writeJson(KEYS.profiles, next);
}

export async function deleteChildProfile(childId: string): Promise<void> {
  writeJson(
    KEYS.profiles,
    readJson<ChildProfileRow[]>(KEYS.profiles, []).filter((p) => p.id !== childId),
  );
  writeJson(
    KEYS.mastery,
    readJson<MasteryRecord[]>(KEYS.mastery, []).filter((m) => m.childId !== childId),
  );
  writeJson(
    KEYS.lessons,
    readJson<LessonStateRow[]>(KEYS.lessons, []).filter((l) => l.childId !== childId),
  );
}

export async function listChildProfiles(): Promise<ChildProfileRow[]> {
  return readJson<ChildProfileRow[]>(KEYS.profiles, []);
}

export async function upsertMasteryRecord(record: MasteryRecord): Promise<void> {
  const all = readJson<MasteryRecord[]>(KEYS.mastery, []);
  const idx = all.findIndex(
    (r) => r.childId === record.childId && r.skillId === record.skillId,
  );
  if (idx >= 0) {
    all[idx] = record;
  } else {
    all.push(record);
  }
  writeJson(KEYS.mastery, all);
}

export async function getMasteryRecords(childId: string): Promise<MasteryRecord[]> {
  const all = readJson<MasteryRecord[]>(KEYS.mastery, []);
  return all
    .filter((r) => r.childId === childId)
    .sort((a, b) => a.nextReviewAt - b.nextReviewAt);
}

export async function getLessonStates(childId: string): Promise<LessonStateRow[]> {
  const all = readJson<LessonStateRow[]>(KEYS.lessons, []);
  return all
    .filter((l) => l.childId === childId)
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function upsertLessonState(row: LessonStateRow): Promise<void> {
  const all = readJson<LessonStateRow[]>(KEYS.lessons, []);
  const idx = all.findIndex(
    (r) => r.childId === row.childId && r.lessonId === row.lessonId,
  );
  if (idx >= 0) {
    all[idx] = {
      ...row,
      bestScore: Math.max(all[idx].bestScore, row.bestScore),
      attempts: all[idx].attempts + 1,
    };
  } else {
    all.push(row);
  }
  writeJson(KEYS.lessons, all);
}

export async function exportChildDataBundle(childId: string): Promise<{
  exportedAt: string;
  schemaVersion: number;
  profile: ChildProfileRow | null;
  masteryRecords: MasteryRecord[];
  lessonStates: LessonStateRow[];
}> {
  const [profiles, masteryRecords, lessonStates] = await Promise.all([
    listChildProfiles(),
    getMasteryRecords(childId),
    getLessonStates(childId),
  ]);
  return {
    exportedAt: new Date().toISOString(),
    schemaVersion: 1,
    profile: profiles.find((p) => p.id === childId) ?? null,
    masteryRecords,
    lessonStates,
  };
}

export async function recordCompletedSkill(input: {
  childId: string;
  skillId: string;
  skillLabel: string;
  domain: MasteryDomain;
}): Promise<void> {
  const now = Date.now();
  const all = await getMasteryRecords(input.childId);
  const existing =
    all.find((r) => r.skillId === input.skillId) ??
    createInitialMastery(input.childId, input.skillId, input.skillLabel, input.domain, now);
  await upsertMasteryRecord(
    computeNextSM2(existing, gradeFromOutcome({ correct: true, attempts: 1 }), now),
  );
  await upsertLessonState({
    childId: input.childId,
    lessonId: input.skillId,
    status: 'completed',
    bestScore: 100,
    attempts: 1,
    updatedAt: now,
  });
}

export async function deleteAllChildData(): Promise<void> {
  writeJson(KEYS.profiles, []);
  writeJson(KEYS.mastery, []);
  writeJson(KEYS.lessons, []);
}
