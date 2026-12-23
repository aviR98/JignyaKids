import { useEffect, useRef } from 'react';
import type * as THREE from 'three';

import type { BuddyRefs } from '@/characters/buildProceduralMesh';
import type { BuddyAnimState } from '@/characters/characterConfig';
import { useFrame } from '@/components/r3f';

type TransformSnapshot = {
  pos: [number, number, number];
  rot: [number, number, number];
  scale: [number, number, number];
};

type RefKey = Exclude<
  keyof BuddyRefs,
  'sparkTuft' | 'sparkGroup' | 'glassesLight' | 'confettiGroup' | 'heartsGroup' | 'zzzGroup' | 'wardrobeGroup' | 'auraPedestal' | 'mouthType'
>;

const SNAPSHOT_KEYS: readonly RefKey[] = [
  'root',
  'body',
  'head',
  'snout',
  'earL',
  'earR',
  'eyeL',
  'eyeR',
  'eyelidL',
  'eyelidR',
  'browL',
  'browR',
  'jaw',
  'cheekL',
  'cheekR',
  'pawL',
  'pawR',
  'legL',
  'legR',
  'tail',
  'throatPuff',
  'scarfTipL',
  'scarfTipR',
  'trunk',
  'mane',
  'wingL',
  'wingR',
  'flipperL',
  'flipperR',
  'glasses',
  'bowTie',
];

const ONE_SHOT_DURATION: Partial<Record<BuddyAnimState, number>> = {
  tap_react: 0.75,
  hint: 1.5,
  victory: 1.8,
  head_pat: 1.65,
  belly_tickle: 1.45,
  ear_wiggle: 0.95,
  foot_hop: 1.05,
  tail_wag: 1.15,
  eat_treat: 1.75,
  dance_spin: 1.9,
};

const CLOSED_LID_ROT = 0.45;

function captureSnapshots(refs: BuddyRefs): Partial<Record<RefKey, TransformSnapshot>> {
  const map: Partial<Record<RefKey, TransformSnapshot>> = {};
  for (const key of SNAPSHOT_KEYS) {
    const obj = refs[key];
    if (obj) {
      map[key] = {
        pos: [obj.position.x, obj.position.y, obj.position.z],
        rot: [obj.rotation.x, obj.rotation.y, obj.rotation.z],
        scale: [obj.scale.x, obj.scale.y, obj.scale.z],
      };
    }
  }
  return map;
}

function dampToRest(
  obj: THREE.Object3D | null,
  snap: TransformSnapshot | undefined,
  alpha: number,
): void {
  if (!obj || !snap) return;
  obj.position.x += (snap.pos[0] - obj.position.x) * alpha;
  obj.position.y += (snap.pos[1] - obj.position.y) * alpha;
  obj.position.z += (snap.pos[2] - obj.position.z) * alpha;
  obj.rotation.x += (snap.rot[0] - obj.rotation.x) * alpha;
  obj.rotation.y += (snap.rot[1] - obj.rotation.y) * alpha;
  obj.rotation.z += (snap.rot[2] - obj.rotation.z) * alpha;
  obj.scale.x += (snap.scale[0] - obj.scale.x) * alpha;
  obj.scale.y += (snap.scale[1] - obj.scale.y) * alpha;
  obj.scale.z += (snap.scale[2] - obj.scale.z) * alpha;
}

function setEyelids(
  refs: BuddyRefs,
  base: Partial<Record<RefKey, TransformSnapshot>>,
  closeAmount: number,
): void {
  // Rest is -1.35 (open above iris for 0.72π lid dome); +0.45 fully covers iris, pupil & catchlights with sleeping lashes
  const clamped = Math.max(0, Math.min(1, closeAmount));
  if (refs.eyelidL && base.eyelidL) {
    refs.eyelidL.rotation.x = base.eyelidL.rot[0] * (1 - clamped) + CLOSED_LID_ROT * clamped;
  }
  if (refs.eyelidR && base.eyelidR) {
    refs.eyelidR.rotation.x = base.eyelidR.rot[0] * (1 - clamped) + CLOSED_LID_ROT * clamped;
  }
}

function setMouthOpen(
  refs: BuddyRefs,
  base: Partial<Record<RefKey, TransformSnapshot>>,
  openAmount: number,
): void {
  if (!refs.jaw || !base.jaw) return;
  const o = Math.max(0.06, Math.min(1.05, openAmount));
  // Owl/penguin beaks pivot via rotation.x; soft mammal/frog mouths scale open on Y.
  if (refs.mouthType === 'beak') {
    refs.jaw.visible = true;
    refs.jaw.rotation.x = base.jaw.rot[0] + o * 0.42;
  } else {
    // Hide the thin closed mouth pocket when shut so it never peeks under a nodded chin (e.g. Hoppy asleep).
    refs.jaw.visible = o > 0.09;
    refs.jaw.scale.y = o;
  }
}

function stepProceduralRig(
  refs: BuddyRefs,
  state: BuddyAnimState,
  t: number,
  e: number,
  base: Partial<Record<RefKey, TransformSnapshot>>,
  blend: number,
  calmFocus: boolean,
  speechPulse: number,
): void {
  for (const key of SNAPSHOT_KEYS) {
    dampToRest(refs[key], base[key], blend);
  }
  if (refs.jaw && refs.mouthType !== 'beak') {
    refs.jaw.visible = refs.jaw.scale.y > 0.095;
  }

  const bRoot = base.root;
  const bBody = base.body;
  const bHead = base.head;
  const bSnout = base.snout;
  const bEarL = base.earL;
  const bEarR = base.earR;
  const bTail = base.tail;
  const bPawL = base.pawL;
  const bPawR = base.pawR;
  const bLegL = base.legL;
  const bLegR = base.legR;
  const bScarfL = base.scarfTipL;
  const bScarfR = base.scarfTipR;
  const bTrunk = base.trunk;
  const bMane = base.mane;
  const bWingL = base.wingL;
  const bWingR = base.wingR;
  const bFlipperL = base.flipperL;
  const bFlipperR = base.flipperR;
  const bBowTie = base.bowTie;
  const bBrowL = base.browL;
  const bBrowR = base.browR;
  const bGlasses = base.glasses;

  const bobAmp = calmFocus ? 0 : 0.032;

  if (refs.confettiGroup) refs.confettiGroup.visible = false;
  if (refs.heartsGroup) refs.heartsGroup.visible = false;
  if (refs.zzzGroup) refs.zzzGroup.visible = false;
  if (refs.glassesLight) refs.glassesLight.intensity = 0;

  // Natural blinking curve every ~3.8s
  const blinkPhase = t % 3.8;
  const autoBlink =
    blinkPhase > 3.6 && blinkPhase < 3.78
      ? Math.sin(((blinkPhase - 3.6) / 0.18) * Math.PI)
      : 0;

  switch (state) {
    case 'idle': {
      if (bRoot) {
        refs.root.position.y = bRoot.pos[1] + Math.sin(t * ((Math.PI * 2) / 2.8)) * bobAmp;
        if (refs.bowTie && !refs.earL) {
          refs.root.rotation.z = bRoot.rot[2] + Math.sin(t * 2.5) * (calmFocus ? 0.02 : 0.055);
        }
      }
      if (bBody && refs.body) {
        const breathe = 1 + Math.sin(t * 1.9) * 0.028;
        refs.body.scale.set(bBody.scale[0] * (1 + (breathe - 1) * 0.5), bBody.scale[1] * breathe, bBody.scale[2] * breathe);
      }
      if (bHead && refs.head) {
        refs.head.rotation.z = bHead.rot[2] + Math.sin(t * 1.15) * 0.048;
        refs.head.rotation.y = bHead.rot[1] + Math.sin(t * 0.68) * 0.075;
      }
      if (bPawL && refs.pawL) refs.pawL.rotation.z = bPawL.rot[2] + Math.sin(t * 1.9) * 0.055;
      if (bPawR && refs.pawR) refs.pawR.rotation.z = bPawR.rot[2] - Math.sin(t * 1.9) * 0.055;
      if (refs.earL && bEarL && Math.floor(t / 3.4) % 2 === 1) {
        refs.earL.rotation.z = bEarL.rot[2] + Math.sin(t * 12) * 0.08;
      }
      if (refs.earR && bEarR && refs.trunk) {
        refs.earR.rotation.y = bEarR.rot[1] + Math.sin(t * 2.0) * 0.12;
        if (refs.earL && bEarL) refs.earL.rotation.y = bEarL.rot[1] - Math.sin(t * 2.0) * 0.12;
      }
      if (refs.sparkTuft) {
        refs.sparkTuft.material.emissiveIntensity = 1.0 + Math.sin(t * 2.3) * 0.28;
      }
      if (refs.throatPuff && base.throatPuff) {
        refs.throatPuff.scale.y = base.throatPuff.scale[1] * (1 + Math.sin(t * 3.8) * 0.14);
      }
      if (refs.scarfTipL && bScarfL) refs.scarfTipL.rotation.x = bScarfL.rot[0] + Math.sin(t * 3.2) * 0.14;
      if (refs.scarfTipR && bScarfR) refs.scarfTipR.rotation.x = bScarfR.rot[0] + Math.sin(t * 3.2 + 0.8) * 0.14;
      if (refs.trunk && bTrunk) refs.trunk.rotation.x = bTrunk.rot[0] + Math.sin(t * 1.9) * 0.13;
      if (refs.tail && bTail) refs.tail.rotation.y = bTail.rot[1] + Math.sin(t * 2.6) * 0.22;
      if (refs.wingL && bWingL && refs.wingR && bWingR) {
        const fl = Math.sin(t * 2.8) * 0.07;
        refs.wingL.rotation.z = bWingL.rot[2] + fl;
        refs.wingR.rotation.z = bWingR.rot[2] - fl;
      }
      if (refs.bowTie && bBowTie) refs.bowTie.rotation.z = bBowTie.rot[2] + Math.sin(t * 2.6) * 0.08;
      if (refs.snout && bSnout) refs.snout.scale.x = bSnout.scale[0] * (1 + Math.sin(t * 2.2) * 0.03);
      setEyelids(refs, base, autoBlink);
      break;
    }

    case 'head_pat': {
      const dur = ONE_SHOT_DURATION.head_pat ?? 1.65;
      const p = Math.min(1, e / dur);
      const env = Math.sin(p * Math.PI);
      if (bHead && refs.head) {
        refs.head.position.y = bHead.pos[1] - env * 0.05;
        refs.head.rotation.z = bHead.rot[2] + Math.sin(e * 9) * 0.08 * env;
        refs.head.rotation.x = bHead.rot[0] + env * 0.08;
      }
      if (bBody && refs.body) {
        refs.body.scale.y = bBody.scale[1] * (1 - env * 0.04);
      }
      // Blissful happy closed eyelids + soft smile
      setEyelids(refs, base, Math.min(1, env * 1.25));
      setMouthOpen(refs, base, 0.28 * env);
      if (refs.tail && bTail) refs.tail.rotation.y = bTail.rot[1] + Math.sin(e * 14) * 0.36;
      if (refs.heartsGroup) {
        refs.heartsGroup.visible = true;
        refs.heartsGroup.position.y = p * 0.38;
        refs.heartsGroup.children.forEach((h, i) => {
          const s = Math.sin(Math.min(1, p * 1.2) * Math.PI) * (0.8 + (i % 2) * 0.25);
          h.scale.setScalar(Math.max(0.01, s));
          h.rotation.y = e * 2.2 + i;
        });
      }
      if (refs.sparkTuft) refs.sparkTuft.material.emissiveIntensity = 1.45;
      break;
    }

    case 'belly_tickle': {
      const dur = ONE_SHOT_DURATION.belly_tickle ?? 1.45;
      const p = Math.min(1, e / dur);
      const env = Math.sin(p * Math.PI);
      const wiggle = Math.sin(e * 20) * env;
      if (bRoot) {
        refs.root.rotation.z = bRoot.rot[2] + wiggle * (calmFocus ? 0.04 : 0.11);
        refs.root.position.y = bRoot.pos[1] + Math.abs(Math.sin(e * 12)) * (calmFocus ? 0.04 : 0.12) * env;
      }
      // Arms hug inward happily while laughing
      if (bPawL && refs.pawL) refs.pawL.rotation.z = bPawL.rot[2] + env * 0.55 + wiggle * 0.12;
      if (bPawR && refs.pawR) refs.pawR.rotation.z = bPawR.rot[2] - env * 0.55 - wiggle * 0.12;
      if (bHead && refs.head) {
        refs.head.rotation.x = bHead.rot[0] - env * 0.14;
        refs.head.rotation.z = bHead.rot[2] - wiggle * 0.1;
      }
      // Big laughing open mouth!
      setMouthOpen(refs, base, 0.35 + Math.abs(Math.sin(e * 14)) * 0.68 * env);
      setEyelids(refs, base, 0.72 * env);
      if (bBrowL && refs.browL) refs.browL.position.y = bBrowL.pos[1] + env * 0.035;
      if (bBrowR && refs.browR) refs.browR.position.y = bBrowR.pos[1] + env * 0.035;
      if (refs.tail && bTail) refs.tail.rotation.y = bTail.rot[1] + Math.sin(e * 18) * 0.4;
      break;
    }

    case 'ear_wiggle': {
      const dur = ONE_SHOT_DURATION.ear_wiggle ?? 0.95;
      const p = Math.min(1, e / dur);
      const env = Math.sin(p * Math.PI);
      const fl = Math.sin(e * 20) * env;
      if (bEarL && refs.earL) refs.earL.rotation.z = bEarL.rot[2] + fl * 0.36;
      if (bEarR && refs.earR) refs.earR.rotation.z = bEarR.rot[2] - fl * 0.36;
      if (bHead && refs.head) refs.head.rotation.z = bHead.rot[2] + Math.sin(e * 10) * 0.14 * env;
      if (bBrowL && refs.browL) refs.browL.position.y = bBrowL.pos[1] + env * 0.05;
      if (bBrowR && refs.browR) refs.browR.position.y = bBrowR.pos[1] + env * 0.05;
      setMouthOpen(refs, base, 0.32 * env);
      if (refs.trunk && bTrunk) refs.trunk.rotation.x = bTrunk.rot[0] - env * 0.5;
      break;
    }

    case 'foot_hop': {
      const dur = ONE_SHOT_DURATION.foot_hop ?? 1.05;
      const p = Math.min(1, e / dur);
      const hop = Math.abs(Math.sin(p * Math.PI * 2));
      if (bRoot) {
        refs.root.position.y = bRoot.pos[1] + hop * (calmFocus ? 0.08 : 0.24);
      }
      if (bLegL && refs.legL) refs.legL.rotation.x = bLegL.rot[0] - Math.sin(p * Math.PI * 4) * 0.32;
      if (bLegR && refs.legR) refs.legR.rotation.x = bLegR.rot[0] + Math.sin(p * Math.PI * 4) * 0.32;
      if (bPawL && refs.pawL) refs.pawL.rotation.z = bPawL.rot[2] - hop * 0.5;
      if (bPawR && refs.pawR) refs.pawR.rotation.z = bPawR.rot[2] + hop * 0.5;
      setMouthOpen(refs, base, 0.42 * hop);
      break;
    }

    case 'tail_wag': {
      const dur = ONE_SHOT_DURATION.tail_wag ?? 1.15;
      const p = Math.min(1, e / dur);
      const env = Math.sin(p * Math.PI);
      if (bTail && refs.tail) {
        refs.tail.rotation.y = bTail.rot[1] + Math.sin(e * 20) * 0.55 * env;
        refs.tail.rotation.x = bTail.rot[0] - env * 0.16;
      }
      if (bRoot) {
        // Peek playfully over shoulder
        refs.root.rotation.y = bRoot.rot[1] + Math.sin(p * Math.PI) * 0.35;
      }
      if (bHead && refs.head) refs.head.rotation.y = bHead.rot[1] - Math.sin(p * Math.PI) * 0.25;
      setMouthOpen(refs, base, 0.3 * env);
      break;
    }

    case 'eat_treat': {
      const dur = ONE_SHOT_DURATION.eat_treat ?? 1.75;
      const p = Math.min(1, e / dur);
      const env = Math.sin(p * Math.PI);
      // Right arm lifts snack up to mouth repeatedly
      if (bPawR && refs.pawR) {
        refs.pawR.rotation.x = bPawR.rot[0] - env * 1.15 + Math.sin(e * 12) * 0.15 * env;
        refs.pawR.rotation.z = bPawR.rot[2] - env * 0.35;
      }
      // Nom-nom-nom chewing motion
      setMouthOpen(refs, base, 0.12 + Math.abs(Math.sin(e * 11)) * 0.65 * env);
      if (bHead && refs.head) {
        refs.head.rotation.x = bHead.rot[0] + Math.sin(e * 11) * 0.06 * env;
      }
      if (p > 0.65) {
        setEyelids(refs, base, Math.sin(((p - 0.65) / 0.35) * Math.PI) * 0.9);
      }
      if (refs.heartsGroup && p > 0.5) {
        const hp = (p - 0.5) * 2;
        refs.heartsGroup.visible = true;
        refs.heartsGroup.position.y = hp * 0.3;
        refs.heartsGroup.children.forEach((h, i) => {
          h.scale.setScalar(Math.max(0.01, Math.sin(hp * Math.PI) * 0.8));
          h.rotation.y = e * 2 + i;
        });
      }
      break;
    }

    case 'dance_spin':
    case 'victory': {
      const dur = ONE_SHOT_DURATION[state] ?? 1.8;
      const p = Math.min(1, e / dur);
      const bounce = Math.abs(Math.sin(p * Math.PI * 2));
      if (bRoot) {
        if (calmFocus) {
          refs.root.position.y = bRoot.pos[1];
          refs.root.rotation.y = bRoot.rot[1];
          refs.root.scale.setScalar(bRoot.scale[0] * (1 + Math.sin(p * Math.PI) * 0.04));
        } else {
          refs.root.position.y = bRoot.pos[1] + bounce * 0.28;
          refs.root.rotation.y = bRoot.rot[1] + p * Math.PI * 2;
        }
      }
      if (bPawL && refs.pawL) refs.pawL.rotation.z = bPawL.rot[2] - bounce * 0.95;
      if (bPawR && refs.pawR) refs.pawR.rotation.z = bPawR.rot[2] + bounce * 0.95;
      if (refs.legL && bLegL) refs.legL.rotation.x = bLegL.rot[0] + Math.sin(p * Math.PI * 4) * 0.25;
      if (refs.legR && bLegR) refs.legR.rotation.x = bLegR.rot[0] - Math.sin(p * Math.PI * 4) * 0.25;
      if (refs.mane && bMane && !calmFocus) {
        const ms = 1 + bounce * 0.12;
        refs.mane.scale.set(bMane.scale[0] * ms, bMane.scale[1] * ms, bMane.scale[2]);
      }
      if (refs.trunk && bTrunk) refs.trunk.rotation.x = bTrunk.rot[0] - bounce * 0.75;
      if (refs.wingL && bWingL && refs.wingR && bWingR) {
        refs.wingL.rotation.z = bWingL.rot[2] - bounce * 0.55;
        refs.wingR.rotation.z = bWingR.rot[2] + bounce * 0.55;
      }
      if (refs.flipperL && bFlipperL && refs.flipperR && bFlipperR) {
        refs.flipperL.rotation.z = bFlipperL.rot[2] - bounce * 0.65;
        refs.flipperR.rotation.z = bFlipperR.rot[2] + bounce * 0.65;
      }
      setMouthOpen(refs, base, 0.45 + bounce * 0.4);
      if (refs.sparkTuft) refs.sparkTuft.material.emissiveIntensity = calmFocus ? 1.2 : 1.75;
      if (refs.confettiGroup && !calmFocus) {
        refs.confettiGroup.visible = true;
        refs.confettiGroup.rotation.y = t * 2.5;
        refs.confettiGroup.position.y = p * 1.2;
      }
      if (refs.auraPedestal) {
        refs.auraPedestal.material.emissiveIntensity = 0.22 + Math.sin(p * Math.PI) * 0.55;
      }
      break;
    }

    case 'tap_react': {
      const dur = ONE_SHOT_DURATION.tap_react ?? 0.75;
      const p = Math.min(1, e / dur);
      const hop = Math.sin(p * Math.PI);
      if (bRoot) {
        refs.root.position.y = bRoot.pos[1] + hop * (calmFocus ? 0.08 : 0.2);
        const squash = 1 + Math.sin(p * Math.PI * 2) * (calmFocus ? 0.04 : 0.1);
        refs.root.scale.set(
          bRoot.scale[0] * (2 - squash),
          bRoot.scale[1] * squash,
          bRoot.scale[2] * (2 - squash),
        );
      }
      if (refs.pawR && bPawR) {
        refs.pawR.rotation.z = bPawR.rot[2] + hop * 1.15;
        refs.pawR.rotation.x = bPawR.rot[0] - hop * 0.4;
      }
      if (refs.flipperL && bFlipperL && refs.flipperR && bFlipperR) {
        refs.flipperL.rotation.z = bFlipperL.rot[2] - hop * 0.6;
        refs.flipperR.rotation.z = bFlipperR.rot[2] + hop * 0.6;
      }
      if (refs.glasses && bGlasses) refs.glasses.position.y = bGlasses.pos[1] + Math.sin(p * Math.PI * 2) * 0.03;
      if (refs.trunk && bTrunk) refs.trunk.rotation.x = bTrunk.rot[0] - hop * 0.55;
      setMouthOpen(refs, base, hop * 0.62);
      if (refs.sparkTuft) refs.sparkTuft.material.emissiveIntensity = 1.5;
      break;
    }

    case 'hint': {
      const dur = ONE_SHOT_DURATION.hint ?? 1.5;
      const p = Math.min(1, e / dur);
      const sway = Math.sin(p * Math.PI);
      if (bHead && refs.head) refs.head.rotation.z = bHead.rot[2] + sway * 0.24;
      if (refs.earL && bEarL) refs.earL.rotation.x = bEarL.rot[0] + sway * 0.25;
      if (refs.pawL && bPawL) refs.pawL.rotation.x = bPawL.rot[0] - sway * 0.65;
      if (refs.trunk && bTrunk) refs.trunk.rotation.x = bTrunk.rot[0] - sway * 0.42;
      if (refs.sparkTuft) refs.sparkTuft.material.emissiveIntensity = 1.15 + Math.sin(t * 14) * 0.5;
      if (refs.glassesLight) refs.glassesLight.intensity = 0.5 + sway * 1.4;
      setMouthOpen(refs, base, sway * 0.3);
      break;
    }

    case 'sleepy_calm': {
      const slow = Math.sin(t * ((Math.PI * 2) / 4.0));
      const isYawning = e < 1.35;
      if (isYawning) {
        const yp = e / 1.35;
        const yawnEnv = Math.sin(yp * Math.PI);
        if (bRoot) {
          refs.root.position.y = bRoot.pos[1] - yp * 0.03;
        }
        if (bHead && refs.head) {
          refs.head.rotation.x = bHead.rot[0] - yawnEnv * 0.16;
          refs.head.rotation.z = bHead.rot[2] + yp * 0.08;
        }
        if (bPawR && refs.pawR) {
          refs.pawR.rotation.x = bPawR.rot[0] - yawnEnv * 1.1;
          refs.pawR.rotation.z = bPawR.rot[2] - yawnEnv * 0.42;
        }
        if (bBody && refs.body) {
          refs.body.scale.y = bBody.scale[1] * (1 + yawnEnv * 0.035);
        }
        setEyelids(refs, base, 0.4 + yp * 0.6);
        setMouthOpen(refs, base, yawnEnv * 0.85);
      } else {
        if (bRoot) {
          refs.root.position.y = bRoot.pos[1] - 0.04 + (calmFocus ? 0 : slow * 0.012);
        }
        if (bHead && refs.head) {
          refs.head.rotation.x = bHead.rot[0] + 0.18 + slow * 0.04;
          refs.head.rotation.z = bHead.rot[2] + 0.14;
        }
        if (bBody && refs.body) {
          const breath = 1 + slow * 0.032;
          refs.body.scale.set(
            bBody.scale[0] * (1 + (breath - 1) * 0.55),
            bBody.scale[1] * breath,
            bBody.scale[2] * breath,
          );
        }
        // Relax arms, ears, wings & tail down into a cozy sleeping posture
        if (bPawL && refs.pawL) refs.pawL.rotation.z = bPawL.rot[2] + 0.18;
        if (bPawR && refs.pawR) refs.pawR.rotation.z = bPawR.rot[2] - 0.18;
        if (bEarL && refs.earL) refs.earL.rotation.z = bEarL.rot[2] + 0.12;
        if (bEarR && refs.earR) refs.earR.rotation.z = bEarR.rot[2] - 0.12;
        if (bWingL && refs.wingL) refs.wingL.rotation.z = bWingL.rot[2] + 0.14;
        if (bWingR && refs.wingR) refs.wingR.rotation.z = bWingR.rot[2] - 0.14;
        if (bTail && refs.tail) refs.tail.rotation.y = bTail.rot[1] + slow * 0.06;

        // 100% closed sleeping lashes
        setEyelids(refs, base, 1.0);
        setMouthOpen(refs, base, 0.06);

        if (refs.zzzGroup) {
          refs.zzzGroup.visible = true;
          const zCycle = (t * 0.55) % 1;
          refs.zzzGroup.position.y = zCycle * 0.22;
          refs.zzzGroup.children.forEach((orb, idx) => {
            const phase = (t * 1.4 + idx * 0.65) % (Math.PI * 2);
            const pulse = 0.72 + Math.sin(phase) * 0.28;
            orb.scale.setScalar(pulse);
            orb.position.x = [0.44, 0.56, 0.68, 0.82][idx] + Math.sin(phase * 0.7) * 0.03;
          });
        }
      }
      if (refs.sparkTuft) refs.sparkTuft.material.emissiveIntensity = 0.48 + slow * 0.12;
      break;
    }
  }

  // Talking-Tom lip-sync on TTS word boundaries (opens jaw; the body-scale pulse lives on the model group)
  if (speechPulse > 0) {
    setMouthOpen(refs, base, Math.max(speechPulse * 0.78, 0.2));
  }
}

/** Imperatively restore every tracked transform to its captured rest pose (no animation bleed). */
function snapToBase(refs: BuddyRefs, base: Partial<Record<RefKey, TransformSnapshot>>): void {
  for (const key of SNAPSHOT_KEYS) {
    const obj = refs[key];
    const snap = base[key];
    if (!obj || !snap) continue;
    obj.position.set(snap.pos[0], snap.pos[1], snap.pos[2]);
    obj.rotation.set(snap.rot[0], snap.rot[1], snap.rot[2]);
    obj.scale.set(snap.scale[0], snap.scale[1], snap.scale[2]);
  }
}

/**
 * Generic Talking-Tom procedural animation driver serving all 10 buddies.
 * Animates blinking eyelids, eyebrows, openable 3D mouth/jaw, articulated
 * arms/legs/tails, floating 3D hearts, and Calm Focus 0.5x scaling.
 */
export function useProceduralAnimation(
  refs: BuddyRefs | null,
  state: BuddyAnimState,
  calmFocus: boolean,
  options?: {
    speechPulse?: number;
    onClipFinish?: (finishedState: BuddyAnimState) => void;
  },
): void {
  const timeRef = useRef(0);
  const clipElapsedRef = useRef(0);
  const finishedRef = useRef(false);
  const prevStateRef = useRef<BuddyAnimState>(state);
  const baseRef = useRef<Partial<Record<RefKey, TransformSnapshot>>>({});
  const onClipFinishRef = useRef(options?.onClipFinish);
  const speechPulseRef = useRef(options?.speechPulse ?? 0);

  useEffect(() => {
    onClipFinishRef.current = options?.onClipFinish;
  }, [options?.onClipFinish]);

  useEffect(() => {
    speechPulseRef.current = options?.speechPulse ?? 0;
  }, [options?.speechPulse]);

  useEffect(() => {
    if (!refs) return;
    // Re-capture rest pose only. Clocks are NOT reset here: a character switch or
    // fullscreen toggle must not replay one-shots or double-fire onClipFinish.
    baseRef.current = captureSnapshots(refs);
  }, [refs]);

  useEffect(() => {
    if (prevStateRef.current === state) return;
    prevStateRef.current = state;
    clipElapsedRef.current = 0;
    finishedRef.current = false;
    // Start the new clip from rest so the previous clip's last frame doesn't bleed in.
    if (refs) snapToBase(refs, baseRef.current);
  }, [state, refs]);

  useFrame((_, rawDelta) => {
    if (!refs) return;
    const dt = Math.min(rawDelta, 0.05) * (calmFocus ? 0.5 : 1.0);
    timeRef.current += dt;
    clipElapsedRef.current += dt;

    stepProceduralRig(
      refs,
      state,
      timeRef.current,
      clipElapsedRef.current,
      baseRef.current,
      Math.min(1, rawDelta * 8),
      calmFocus,
      speechPulseRef.current,
    );

    const dur = ONE_SHOT_DURATION[state];
    if (dur !== undefined && clipElapsedRef.current >= dur && !finishedRef.current) {
      finishedRef.current = true;
      onClipFinishRef.current?.(state);
    }
  });
}
