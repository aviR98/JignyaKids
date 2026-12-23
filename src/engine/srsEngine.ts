export type MasteryDomain =
  | 'colors'
  | 'shapes'
  | 'counting'
  | 'patterns'
  | 'addition'
  | 'phonics'
  | 'tracing'
  | 'visual-logic'
  | 'jigsaw'
  | 'flashcard'
  | 'spelling';

export type QualityGrade = 0 | 1 | 2 | 3 | 4 | 5;

export type MasteryRecord = {
  childId: string;
  skillId: string;
  skillLabel: string;
  domain: MasteryDomain;
  easinessFactor: number;
  intervalDays: number;
  repetitions: number;
  lapses: number;
  lastQuality: QualityGrade | null;
  lastReviewedAt: number | null;
  nextReviewAt: number;
};

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const MIN_EASINESS = 1.3;
const DEFAULT_EASINESS = 2.5;

/**
 * Converts a child's puzzle or tracing interaction into an SM-2 quality grade (0–5).
 * Designed to avoid harsh punishment while still scheduling spaced review accurately.
 */
export function gradeFromOutcome(params: {
  correct: boolean;
  attempts: number;
  usedHint?: boolean;
}): QualityGrade {
  const { correct, attempts, usedHint = false } = params;
  if (!correct) {
    return attempts <= 1 ? 2 : 1;
  }
  if (usedHint) return 3;
  if (attempts <= 1) return 5;
  if (attempts === 2) return 4;
  return 3;
}

export function createInitialMastery(
  childId: string,
  skillId: string,
  skillLabel: string,
  domain: MasteryDomain,
  now: number = Date.now(),
): MasteryRecord {
  return {
    childId,
    skillId,
    skillLabel,
    domain,
    easinessFactor: DEFAULT_EASINESS,
    intervalDays: 0,
    repetitions: 0,
    lapses: 0,
    lastQuality: null,
    lastReviewedAt: null,
    nextReviewAt: now,
  };
}

/**
 * Pure SuperMemo-2 (SM-2) update calculation.
 */
export function computeNextSM2(
  record: MasteryRecord,
  quality: QualityGrade,
  now: number = Date.now(),
): MasteryRecord {
  const safeQInput = Number.isFinite(quality) ? quality : 0;
  const clampedQ = Math.max(0, Math.min(5, Math.round(safeQInput))) as QualityGrade;

  const safeEF = Number.isFinite(record.easinessFactor)
    ? Math.max(MIN_EASINESS, record.easinessFactor)
    : DEFAULT_EASINESS;
  const safeReps = Number.isFinite(record.repetitions)
    ? Math.max(0, Math.floor(record.repetitions))
    : 0;
  const safeInterval = Number.isFinite(record.intervalDays)
    ? Math.max(0, Math.floor(record.intervalDays))
    : 0;
  const safeLapses = Number.isFinite(record.lapses)
    ? Math.max(0, Math.floor(record.lapses))
    : 0;
  const safeNow = Number.isFinite(now) ? now : Date.now();

  const efDelta = 0.1 - (5 - clampedQ) * (0.08 + (5 - clampedQ) * 0.02);
  const nextEF = Number(Math.max(MIN_EASINESS, safeEF + efDelta).toFixed(3));

  let nextRepetitions = safeReps;
  let nextIntervalDays = safeInterval;
  let nextLapses = safeLapses;

  if (clampedQ < 3) {
    nextRepetitions = 0;
    nextIntervalDays = 1;
    nextLapses += 1;
  } else {
    nextRepetitions += 1;
    if (nextRepetitions === 1) {
      nextIntervalDays = 1;
    } else if (nextRepetitions === 2) {
      nextIntervalDays = 6;
    } else {
      const baseInterval = Math.max(1, safeInterval);
      nextIntervalDays = Math.max(1, Math.round(baseInterval * nextEF));
    }
  }

  return {
    ...record,
    easinessFactor: nextEF,
    intervalDays: nextIntervalDays,
    repetitions: nextRepetitions,
    lapses: nextLapses,
    lastQuality: clampedQ,
    lastReviewedAt: safeNow,
    nextReviewAt: safeNow + nextIntervalDays * MS_PER_DAY,
  };
}

export function selectDueSkills(
  records: MasteryRecord[],
  now: number = Date.now(),
  limit: number = 10,
): MasteryRecord[] {
  return records
    .filter((r) => r.nextReviewAt <= now)
    .sort((a, b) => {
      if (a.nextReviewAt !== b.nextReviewAt) {
        return a.nextReviewAt - b.nextReviewAt;
      }
      if (a.easinessFactor !== b.easinessFactor) {
        return a.easinessFactor - b.easinessFactor;
      }
      return b.lapses - a.lapses;
    })
    .slice(0, limit);
}

export function selectMissedSkillsForWorksheet(
  records: MasteryRecord[],
  limit: number = 6,
): MasteryRecord[] {
  const candidates = records.filter(
    (r) => r.lapses > 0 || (r.lastQuality !== null && r.lastQuality < 4),
  );

  const source = candidates.length > 0 ? candidates : records;

  return [...source]
    .sort((a, b) => {
      if (b.lapses !== a.lapses) return b.lapses - a.lapses;
      const qA = a.lastQuality ?? 3;
      const qB = b.lastQuality ?? 3;
      if (qA !== qB) return qA - qB;
      return a.easinessFactor - b.easinessFactor;
    })
    .slice(0, limit);
}

export function computeMasteryPercent(records: MasteryRecord[]): number {
  if (records.length === 0) return 0;
  const mastered = records.filter((r) => r.repetitions >= 2 && (r.lastQuality ?? 0) >= 4).length;
  return Math.round((mastered / records.length) * 100);
}

export function computeDomainMasteryPercent(
  records: MasteryRecord[],
  domains: MasteryDomain[],
): number | null {
  const subset = records.filter((r) => domains.includes(r.domain));
  if (subset.length === 0) return null;
  const avg = subset.reduce((sum, r) => {
    const q = r.lastQuality ?? 0;
    const score = q >= 4 ? 100 : q === 3 ? 72 : q === 2 ? 45 : 25;
    return sum + score;
  }, 0);
  return Math.round(avg / subset.length);
}
