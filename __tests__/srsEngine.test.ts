import fs from 'node:fs';
import path from 'node:path';

import {
  computeMasteryPercent,
  computeNextSM2,
  createInitialMastery,
  gradeFromOutcome,
  selectDueSkills,
} from '@/engine/srsEngine';

const NOW = 1_760_000_000_000;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Mirrors sort-match.tsx round-level single-lapse guard so repeated toddler
 * mis-taps on the same question round record at most ONE SM-2 lapse.
 */
function createRoundLapseGuard() {
  let recordedWrongForSeq: number | null = null;
  return {
    shouldRecordWrongTap(seq: number): boolean {
      if (recordedWrongForSeq === seq) return false;
      recordedWrongForSeq = seq;
      return true;
    },
  };
}

describe('SM-2 Spaced Repetition Regression Suite', () => {
  test('repeated wrong taps on the same puzzle round record AT MOST ONE SM-2 lapse', () => {
    const guard = createRoundLapseGuard();
    let record = createInitialMastery(
      'child-1',
      'math-miss-4-to-9',
      '4 + 5 = 9',
      'addition',
      NOW,
    );

    // Simulate 5 frantic toddler mis-taps on round seq=0.
    let persistedWrongCalls = 0;
    for (let attempt = 1; attempt <= 5; attempt += 1) {
      if (guard.shouldRecordWrongTap(0)) {
        persistedWrongCalls += 1;
        const q = gradeFromOutcome({ correct: false, attempts: attempt });
        record = computeNextSM2(record, q, NOW + attempt * 100);
      }
    }

    expect(persistedWrongCalls).toBe(1);
    expect(record.lapses).toBe(1);
    expect(record.repetitions).toBe(0);
    expect(record.intervalDays).toBe(1);

    // Moving to a new round seq=1 allows a fresh lapse if missed there.
    expect(guard.shouldRecordWrongTap(1)).toBe(true);
    expect(guard.shouldRecordWrongTap(1)).toBe(false);
  });

  test('sort-match.tsx enforces the recordedWrongForSeqRef guard before persistSM2(false)', () => {
    const srcPath = path.resolve(process.cwd(), 'src/app/game/sort-match.tsx');
    const source = fs.readFileSync(srcPath, 'utf8');
    expect(source).toContain('recordedWrongForSeqRef.current !== seq');
    expect(source).toContain('recordedWrongForSeqRef.current = seq');
    expect(source).toMatch(
      /if\s*\(recordedWrongForSeqRef\.current\s*!==\s*seq\)\s*\{[\s\S]*?persistSM2\(puzzle,\s*false,/,
    );
  });

  test('interval progression and EF >= 1.3 floor remain valid', () => {
    let r = createInitialMastery('child-1', 'count-dots-3', 'Count 3', 'counting', NOW);
    r = computeNextSM2(r, 5, NOW);
    expect(r.repetitions).toBe(1);
    expect(r.intervalDays).toBe(1);
    expect(r.nextReviewAt).toBe(NOW + DAY_MS);

    r = computeNextSM2(r, 5, NOW + DAY_MS);
    expect(r.repetitions).toBe(2);
    expect(r.intervalDays).toBe(6);

    r = computeNextSM2(r, 4, NOW + 7 * DAY_MS);
    expect(r.repetitions).toBe(3);
    expect(r.intervalDays).toBeGreaterThanOrEqual(15);

    // Repeated lapses never drive EF below 1.3.
    for (let i = 0; i < 12; i += 1) {
      r = computeNextSM2(r, 0, NOW + (10 + i) * DAY_MS);
    }
    expect(r.easinessFactor).toBeGreaterThanOrEqual(1.3);
    expect(r.lapses).toBe(12);
    expect(r.repetitions).toBe(0);
  });

  test('corrupted NaN records recover cleanly and new domains are accepted', () => {
    const corrupted = {
      ...createInitialMastery('c', 'vl-odd-1', 'Odd One Out', 'visual-logic', NOW),
      easinessFactor: Number.NaN,
      intervalDays: Number.NaN,
      repetitions: -3,
      lapses: Number.NaN,
    };
    const recovered = computeNextSM2(corrupted, 4, NOW);
    expect(Number.isFinite(recovered.easinessFactor)).toBe(true);
    expect(recovered.repetitions).toBe(1);
    expect(recovered.intervalDays).toBe(1);
    expect(recovered.lapses).toBe(0);

    const due = selectDueSkills([
      createInitialMastery('c', 'jigsaw-treehouse', 'Treehouse', 'jigsaw', NOW - 5_000),
      createInitialMastery('c', 'spell-bear', 'BEAR', 'spelling', NOW - 1_000),
    ], NOW);
    expect(due.map((d) => d.skillId)).toEqual(['jigsaw-treehouse', 'spell-bear']);
    expect(computeMasteryPercent([recovered])).toBe(0);
  });
});
