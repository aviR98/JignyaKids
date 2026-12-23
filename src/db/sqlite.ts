import * as Crypto from 'expo-crypto';
import * as SQLite from 'expo-sqlite';

import {
  computeNextSM2,
  createInitialMastery,
  gradeFromOutcome,
  type MasteryDomain,
  type MasteryRecord,
  type QualityGrade,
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

const DB_NAME = 'jignyakids_local_v1.db';
const SCHEMA_VERSION = 1;

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function initializeDatabase(db: SQLite.SQLiteDatabase): Promise<void> {
  // Connection pragmas stay outside the migration transaction.
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

  const versionRow = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  if (!versionRow) {
    throw new Error('Could not read SQLite user_version');
  }
  if (versionRow.user_version > SCHEMA_VERSION) {
    throw new Error(
      `Database schema version ${versionRow.user_version} is newer than supported version ${SCHEMA_VERSION}`,
    );
  }
  if (versionRow.user_version === SCHEMA_VERSION) {
    return;
  }

  await db.withTransactionAsync(async () => {
    if (versionRow.user_version < 1) {
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS child_profiles (
          id TEXT PRIMARY KEY NOT NULL,
          nickname TEXT NOT NULL,
          avatar_id TEXT NOT NULL,
          age_band TEXT NOT NULL,
          created_at INTEGER NOT NULL,
          mystery_eggs INTEGER NOT NULL DEFAULT 0,
          stickers_count INTEGER NOT NULL DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS mastery_records (
          child_id TEXT NOT NULL,
          skill_id TEXT NOT NULL,
          skill_label TEXT NOT NULL,
          domain TEXT NOT NULL,
          easiness_factor REAL NOT NULL DEFAULT 2.5,
          interval_days INTEGER NOT NULL DEFAULT 0,
          repetitions INTEGER NOT NULL DEFAULT 0,
          lapses INTEGER NOT NULL DEFAULT 0,
          last_quality INTEGER,
          last_reviewed_at INTEGER,
          next_review_at INTEGER NOT NULL,
          PRIMARY KEY (child_id, skill_id),
          FOREIGN KEY (child_id) REFERENCES child_profiles(id) ON DELETE CASCADE
        );

        CREATE INDEX IF NOT EXISTS idx_mastery_due
          ON mastery_records (child_id, next_review_at);

        CREATE TABLE IF NOT EXISTS lesson_state (
          child_id TEXT NOT NULL,
          lesson_id TEXT NOT NULL,
          status TEXT NOT NULL,
          best_score INTEGER NOT NULL DEFAULT 0,
          attempts INTEGER NOT NULL DEFAULT 0,
          updated_at INTEGER NOT NULL,
          PRIMARY KEY (child_id, lesson_id),
          FOREIGN KEY (child_id) REFERENCES child_profiles(id) ON DELETE CASCADE
        );

        PRAGMA user_version = 1;
      `);
    }
  });
}

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DB_NAME);
      await initializeDatabase(db);
      return db;
    })().catch((err) => {
      // Never permanently cache a rejected initialization promise.
      dbPromise = null;
      throw err;
    });
  }
  return dbPromise;
}

export async function ensureLocalDatabaseReady(): Promise<void> {
  await getDatabase();
}

export async function createChildProfile(input: {
  id?: string;
  nickname: string;
  avatarId: ExplorerAvatarId;
  ageBand: AgeBand;
}): Promise<ChildProfileRow> {
  const db = await getDatabase();
  const profile: ChildProfileRow = {
    id: input.id ?? Crypto.randomUUID(),
    nickname: input.nickname.trim() || 'Little Explorer',
    avatarId: input.avatarId,
    ageBand: input.ageBand,
    createdAt: Date.now(),
    mysteryEggs: 0,
    stickersCount: 0,
  };

  await db.runAsync(
    `INSERT OR REPLACE INTO child_profiles (id, nickname, avatar_id, age_band, created_at, mystery_eggs, stickers_count)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    profile.id,
    profile.nickname,
    profile.avatarId,
    profile.ageBand,
    profile.createdAt,
    profile.mysteryEggs,
    profile.stickersCount,
  );

  return profile;
}

export async function updateChildProfileCounters(
  childId: string,
  mysteryEggs: number,
  stickersCount: number,
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE child_profiles SET mystery_eggs = ?, stickers_count = ? WHERE id = ?`,
    mysteryEggs,
    stickersCount,
    childId,
  );
}

export async function deleteChildProfile(childId: string): Promise<void> {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM lesson_state WHERE child_id = ?', childId);
    await db.runAsync('DELETE FROM mastery_records WHERE child_id = ?', childId);
    await db.runAsync('DELETE FROM child_profiles WHERE id = ?', childId);
  });
}

export async function listChildProfiles(): Promise<ChildProfileRow[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{
    id: string;
    nickname: string;
    avatar_id: ExplorerAvatarId;
    age_band: AgeBand;
    created_at: number;
    mystery_eggs: number;
    stickers_count: number;
  }>('SELECT * FROM child_profiles ORDER BY created_at DESC');

  return rows.map((r) => ({
    id: r.id,
    nickname: r.nickname,
    avatarId: r.avatar_id,
    ageBand: r.age_band,
    createdAt: r.created_at,
    mysteryEggs: r.mystery_eggs,
    stickersCount: r.stickers_count,
  }));
}

export async function upsertMasteryRecord(record: MasteryRecord): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO mastery_records (
      child_id, skill_id, skill_label, domain,
      easiness_factor, interval_days, repetitions, lapses,
      last_quality, last_reviewed_at, next_review_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(child_id, skill_id) DO UPDATE SET
      skill_label = excluded.skill_label,
      domain = excluded.domain,
      easiness_factor = excluded.easiness_factor,
      interval_days = excluded.interval_days,
      repetitions = excluded.repetitions,
      lapses = excluded.lapses,
      last_quality = excluded.last_quality,
      last_reviewed_at = excluded.last_reviewed_at,
      next_review_at = excluded.next_review_at`,
    record.childId,
    record.skillId,
    record.skillLabel,
    record.domain,
    record.easinessFactor,
    record.intervalDays,
    record.repetitions,
    record.lapses,
    record.lastQuality,
    record.lastReviewedAt,
    record.nextReviewAt,
  );
}

export async function getMasteryRecords(childId: string): Promise<MasteryRecord[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{
    child_id: string;
    skill_id: string;
    skill_label: string;
    domain: MasteryDomain;
    easiness_factor: number;
    interval_days: number;
    repetitions: number;
    lapses: number;
    last_quality: number | null;
    last_reviewed_at: number | null;
    next_review_at: number;
  }>(
    'SELECT * FROM mastery_records WHERE child_id = ? ORDER BY next_review_at ASC',
    childId,
  );

  return rows.map((r) => ({
    childId: r.child_id,
    skillId: r.skill_id,
    skillLabel: r.skill_label,
    domain: r.domain,
    easinessFactor: r.easiness_factor,
    intervalDays: r.interval_days,
    repetitions: r.repetitions,
    lapses: r.lapses,
    lastQuality: (r.last_quality === null ? null : r.last_quality) as QualityGrade | null,
    lastReviewedAt: r.last_reviewed_at,
    nextReviewAt: r.next_review_at,
  }));
}

export async function getLessonStates(childId: string): Promise<LessonStateRow[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{
    child_id: string;
    lesson_id: string;
    status: LessonStateRow['status'];
    best_score: number;
    attempts: number;
    updated_at: number;
  }>('SELECT * FROM lesson_state WHERE child_id = ? ORDER BY updated_at DESC', childId);

  return rows.map((r) => ({
    childId: r.child_id,
    lessonId: r.lesson_id,
    status: r.status,
    bestScore: r.best_score,
    attempts: r.attempts,
    updatedAt: r.updated_at,
  }));
}

export async function upsertLessonState(row: LessonStateRow): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO lesson_state (child_id, lesson_id, status, best_score, attempts, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(child_id, lesson_id) DO UPDATE SET
       status = excluded.status,
       best_score = MAX(lesson_state.best_score, excluded.best_score),
       attempts = lesson_state.attempts + 1,
       updated_at = excluded.updated_at`,
    row.childId,
    row.lessonId,
    row.status,
    row.bestScore,
    row.attempts,
    row.updatedAt,
  );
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
    schemaVersion: SCHEMA_VERSION,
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
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    await db.execAsync(`
      DELETE FROM lesson_state;
      DELETE FROM mastery_records;
      DELETE FROM child_profiles;
    `);
  });
}
