import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  computeDomainMasteryPercent,
  computeMasteryPercent,
  computeNextSM2,
  createInitialMastery,
  gradeFromOutcome,
  selectDueSkills,
  selectMissedSkillsForWorksheet,
} from '../srsEngine.ts';

describe('srsEngine SM-2', () => {
  it('progresses intervals cleanly on passing reviews (1 -> 6 -> rounded EF*6)', () => {
    const start = 1_700_000_000_000;
    const init = createInitialMastery('c1', 'math-add-4-plus-3', '4 + 3 = 7', 'addition', start);
    const r1 = computeNextSM2(init, 5, start);
    assert.equal(r1.repetitions, 1);
    assert.equal(r1.intervalDays, 1);
    assert.equal(r1.easinessFactor, 2.6);

    const r2 = computeNextSM2(r1, 4, start);
    assert.equal(r2.repetitions, 2);
    assert.equal(r2.intervalDays, 6);
    assert.ok(r2.easinessFactor >= 1.3);

    const r3 = computeNextSM2(r2, 5, start);
    assert.equal(r3.repetitions, 3);
    assert.equal(r3.intervalDays, Math.round(6 * r3.easinessFactor));
    assert.equal(r3.nextReviewAt, start + r3.intervalDays * 86_400_000);
  });

  it('clamps easiness factor >= 1.3 across repeated misses and resets reps gently', () => {
    let rec = createInitialMastery('c1', 'shape-sort-circle', 'Circle', 'shapes', 1000);
    for (let i = 0; i < 12; i += 1) {
      rec = computeNextSM2(rec, 0, 1000);
    }
    assert.equal(rec.easinessFactor, 1.3);
    assert.equal(rec.repetitions, 0);
    assert.equal(rec.intervalDays, 1);
    assert.equal(rec.lapses, 12);
    assert.ok(Number.isFinite(rec.nextReviewAt));
  });

  it('recovers safely from NaN or negative corrupted inputs', () => {
    const bad = {
      ...createInitialMastery('c1', 's', 'S', 'addition', 1000),
      easinessFactor: Number.NaN,
      intervalDays: -99,
      repetitions: -5,
      lapses: Number.NaN,
    };
    const next = computeNextSM2(bad, Number.NaN as 0, Number.NaN);
    assert.ok(Number.isFinite(next.easinessFactor) && next.easinessFactor >= 1.3);
    assert.ok(Number.isFinite(next.intervalDays) && next.intervalDays >= 1);
    assert.equal(next.repetitions, 0);
    assert.equal(next.lapses, 1);
    assert.ok(Number.isFinite(next.nextReviewAt) && next.nextReviewAt > 0);
  });

  it('grades outcomes and orders due / missed worksheet skills', () => {
    assert.equal(gradeFromOutcome({ correct: true, attempts: 1 }), 5);
    assert.equal(gradeFromOutcome({ correct: true, attempts: 1, usedHint: true }), 3);
    assert.equal(gradeFromOutcome({ correct: false, attempts: 2 }), 1);

    const a = { ...createInitialMastery('c1', 'a', 'A', 'addition', 100), lapses: 2, lastQuality: 2 as const, nextReviewAt: 500 };
    const b = { ...createInitialMastery('c1', 'b', 'B', 'phonics', 100), lapses: 0, lastQuality: 5 as const, repetitions: 3, nextReviewAt: 200 };
    const due = selectDueSkills([a, b], 300);
    assert.equal(due[0]?.skillId, 'b');

    const missed = selectMissedSkillsForWorksheet([a, b], 2);
    assert.equal(missed[0]?.skillId, 'a');
    assert.equal(computeMasteryPercent([a, b]), 50);
    assert.equal(computeDomainMasteryPercent([a, b], ['phonics']), 100);
    assert.equal(computeDomainMasteryPercent([a, b], ['tracing']), null);
  });
});
