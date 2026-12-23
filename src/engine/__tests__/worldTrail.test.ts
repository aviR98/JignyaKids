import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  buildTrailSteps,
  getNextSafeZoneStep,
  getSafeZoneInfo,
  getSafeZoneInterval,
  getStepCurveOffset,
  getStepDomain,
  isSafeZoneStep,
} from '../worldTrail.ts';

describe('worldTrail infinite map & post-100 Safe Zones', () => {
  it('places Safe Zones every 10th step through step 100', () => {
    for (let s = 1; s <= 100; s += 1) {
      assert.equal(isSafeZoneStep(s), s % 10 === 0, `Step ${s}`);
      assert.equal(getSafeZoneInterval(s), 10);
    }
    assert.equal(getSafeZoneInfo(10, 'cowboy')?.tier, 'camp');
    assert.match(getSafeZoneInfo(10, 'cowboy')?.title ?? '', /Campfire/);
    assert.match(getSafeZoneInfo(10, 'forest')?.title ?? '', /Mossy Glade/);
  });

  it('expands Safe Zone intervals post-step 100 (15 for 101..250, 25 for 251+)', () => {
    assert.equal(getSafeZoneInterval(101), 15);
    assert.equal(isSafeZoneStep(110), false);
    assert.equal(isSafeZoneStep(115), true);
    assert.equal(isSafeZoneStep(130), true);
    assert.equal(getSafeZoneInfo(115, 'cowboy')?.tier, 'village');
    assert.equal(getSafeZoneInfo(115, 'forest')?.rewardStars, 45);

    assert.equal(getSafeZoneInterval(251), 25);
    assert.equal(isSafeZoneStep(265), false);
    assert.equal(isSafeZoneStep(275), true);
    assert.equal(getSafeZoneInfo(275, 'cowboy')?.tier, 'town');
    assert.equal(getSafeZoneInfo(275, 'forest')?.rewardStars, 75);
  });

  it('computes next Safe Zone across tier transitions cleanly', () => {
    assert.equal(getNextSafeZoneStep(1), 10);
    assert.equal(getNextSafeZoneStep(99), 100);
    assert.equal(getNextSafeZoneStep(100), 115);
    assert.equal(getNextSafeZoneStep(115), 130);
    assert.equal(getNextSafeZoneStep(250), 275);
    assert.equal(getNextSafeZoneStep(275), 300);
  });

  it('builds expanding trail windows and bounded S-curve offsets', () => {
    assert.equal(buildTrailSteps(1).length, 120);
    assert.equal(buildTrailSteps(125, 30, 120).length, 155);
    for (let s = 1; s <= 50; s += 1) {
      const off = getStepCurveOffset(s);
      assert.ok(off >= -1 && off <= 1);
      assert.ok(getStepDomain(s, 'math').length > 0);
    }
  });
});
