import * as THREE from 'three';

import {
  getCharacterConfig,
  type BuddyHitZone,
  type CharacterId,
} from '@/characters/characterConfig';
import {
  getContactShadowTexture,
  getPlushBumpTexture,
} from '@/characters/studioEnvironment';
import type { BuddyLoadout } from '@/constants/wardrobe';
import { buddyClayColors } from '@/theme/buddyColors';

export interface BuddyRefs {
  root: THREE.Group;
  body: THREE.Object3D | null;
  head: THREE.Object3D | null;
  snout: THREE.Object3D | null;
  earL: THREE.Object3D | null;
  earR: THREE.Object3D | null;
  eyeL: THREE.Object3D | null;
  eyeR: THREE.Object3D | null;
  eyelidL: THREE.Object3D | null;
  eyelidR: THREE.Object3D | null;
  browL: THREE.Object3D | null;
  browR: THREE.Object3D | null;
  jaw: THREE.Object3D | null;
  cheekL: THREE.Object3D | null;
  cheekR: THREE.Object3D | null;
  pawL: THREE.Object3D | null;
  pawR: THREE.Object3D | null;
  legL: THREE.Object3D | null;
  legR: THREE.Object3D | null;
  tail: THREE.Object3D | null;
  sparkTuft: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial> | null;
  sparkGroup: THREE.Group | null;
  throatPuff: THREE.Object3D | null;
  scarfTipL: THREE.Object3D | null;
  scarfTipR: THREE.Object3D | null;
  trunk: THREE.Object3D | null;
  mane: THREE.Object3D | null;
  wingL: THREE.Object3D | null;
  wingR: THREE.Object3D | null;
  flipperL: THREE.Object3D | null;
  flipperR: THREE.Object3D | null;
  glasses: THREE.Object3D | null;
  glassesLight: THREE.PointLight | null;
  bowTie: THREE.Object3D | null;
  mouthType: 'beak' | 'mouth';
  confettiGroup: THREE.Group | null;
  heartsGroup: THREE.Group | null;
  zzzGroup: THREE.Group | null;
  wardrobeGroup: THREE.Group | null;
  auraPedestal: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial> | null;
}

export interface ProceduralBuddyBuild {
  group: THREE.Group;
  refs: BuddyRefs;
  dispose: () => void;
}

export interface ProceduralBuildOptions {
  lowPoly?: boolean;
  auraColor?: string;
  equipped?: BuddyLoadout;
}

type Segs = { w: number; h: number; cap: number; curve: number };

function getSegments(lowPoly: boolean): Segs {
  return lowPoly
    ? { w: 20, h: 16, cap: 8, curve: 14 }
    : { w: 32, h: 24, cap: 12, curve: 22 };
}

function tagHitZone(obj: THREE.Object3D, zone: BuddyHitZone): void {
  obj.userData.hitZone = zone;
  obj.traverse((child) => {
    child.userData.hitZone = zone;
  });
}

/** Tactile velvet/plush clay PBR material with self-colored sheen and micro-grain bump. */
function makePlushMat(
  color: string,
  extra?: Partial<THREE.MeshPhysicalMaterialParameters>,
): THREE.MeshPhysicalMaterial {
  const bump = getPlushBumpTexture();
  const sheenTint = new THREE.Color(color).offsetHSL(0, 0.06, 0.14);
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.72,
    metalness: 0.0,
    clearcoat: 0.16,
    clearcoatRoughness: 0.65,
    sheen: 0.34,
    sheenRoughness: 0.7,
    sheenColor: sheenTint,
    bumpMap: bump,
    bumpScale: 0.015,
    ...extra,
  });
}

function makeSmoothMat(
  color: string,
  extra?: Partial<THREE.MeshPhysicalMaterialParameters>,
): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.28,
    metalness: 0.0,
    clearcoat: 0.85,
    clearcoatRoughness: 0.18,
    ...extra,
  });
}

function makeGlossyMat(color: string): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.08,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });
}

function makeSpecDotMat(): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({ color: buddyClayColors.pureWhite });
}

function createEmptyRefs(root: THREE.Group): BuddyRefs {
  return {
    root,
    body: null,
    head: null,
    snout: null,
    earL: null,
    earR: null,
    eyeL: null,
    eyeR: null,
    eyelidL: null,
    eyelidR: null,
    browL: null,
    browR: null,
    jaw: null,
    cheekL: null,
    cheekR: null,
    pawL: null,
    pawR: null,
    legL: null,
    legR: null,
    tail: null,
    sparkTuft: null,
    sparkGroup: null,
    throatPuff: null,
    scarfTipL: null,
    scarfTipR: null,
    trunk: null,
    mane: null,
    wingL: null,
    wingR: null,
    flipperL: null,
    flipperR: null,
    glasses: null,
    glassesLight: null,
    bowTie: null,
    mouthType: 'mouth',
    confettiGroup: null,
    heartsGroup: null,
    zzzGroup: null,
    wardrobeGroup: null,
    auraPedestal: null,
  };
}

/** Organic plump pear-shaped baby-animal torso (no straight soda-can cylinder!). */
function createPearTorsoGeometry(
  segs: Segs,
  opts?: { widthScale?: number; depthScale?: number; height?: number; bellyBulge?: number },
): THREE.BufferGeometry {
  const ws = opts?.widthScale ?? 1.0;
  const ds = opts?.depthScale ?? 0.96;
  const h = opts?.height ?? 0.84;
  const bulge = opts?.bellyBulge ?? 0.075;

  const profile: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.24, 0.02),
    new THREE.Vector2(0.39, 0.11),
    new THREE.Vector2(0.47, 0.25),
    new THREE.Vector2(0.48, 0.39),
    new THREE.Vector2(0.43, 0.56),
    new THREE.Vector2(0.35, 0.72),
    new THREE.Vector2(0.25, 0.81),
    new THREE.Vector2(0.0, h),
  ];
  const geom = new THREE.LatheGeometry(profile, segs.w);
  const pos = geom.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) * ws;
    const y = pos.getY(i) * (h / 0.84);
    let z = pos.getZ(i) * ds;
    if (z > 0) {
      const t = Math.max(0, 1 - Math.abs((y - h * 0.36) / (h * 0.45)));
      z += bulge * t * (z / 0.48);
    }
    pos.setXYZ(i, x, y, z);
  }
  geom.computeVertexNormals();
  return geom;
}

/** Smooth sculpted baby-animal head with chubby puffed lower cheeks. */
function createSculptedHeadGeometry(
  r: number,
  segs: Segs,
  opts?: { width?: number; height?: number; depth?: number; cheekPuff?: number },
): THREE.BufferGeometry {
  const geom = new THREE.SphereGeometry(r, segs.w + 4, segs.h + 4);
  const w = opts?.width ?? 1.06;
  const h = opts?.height ?? 0.96;
  const d = opts?.depth ?? 0.96;
  const puff = opts?.cheekPuff ?? 0.085;
  const pos = geom.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i) * w;
    let y = pos.getY(i) * h;
    let z = pos.getZ(i) * d;
    // Soft cheek puff on lower front-sides
    if (y < 0.06 * r && z > -0.15 * r) {
      const cheekMask =
        Math.exp(-Math.pow((y + 0.16 * r) / (0.28 * r), 2)) *
        Math.exp(-Math.pow((Math.abs(x) - 0.34 * r) / (0.3 * r), 2)) *
        Math.max(0, (z + 0.15 * r) / (r * d));
      x += Math.sign(x) * puff * r * cheekMask;
      z += puff * 0.55 * r * cheekMask;
    }
    // Gentle chin tuck
    if (y < -0.45 * r) {
      y *= 0.93;
    }
    pos.setXYZ(i, x, y, z);
  }
  geom.computeVertexNormals();
  return geom;
}

/** Smooth tapered organic tube with rounded hemisphere caps along a 3D Catmull-Rom curve. */
function addTaperedCurveMesh(
  parent: THREE.Object3D,
  points: THREE.Vector3[],
  rStart: number,
  rEnd: number,
  mat: THREE.Material,
  segs: Segs,
  radialSegs?: number,
): THREE.Group {
  const group = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3(points);
  const steps = segs.curve;
  const rSeg = radialSegs ?? Math.max(12, Math.floor(segs.w * 0.6));
  const geom = new THREE.TubeGeometry(curve, steps, 1.0, rSeg, false);
  const pos = geom.attributes.position as THREE.BufferAttribute;

  const ringVerts = rSeg + 1;
  const center = new THREE.Vector3();
  const vertex = new THREE.Vector3();

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    curve.getPointAt(t, center);
    const radius = rStart + (rEnd - rStart) * t;
    // Organic mid-curve fullness for fluffy tails/limbs
    const swell = Math.sin(t * Math.PI) * (rStart - rEnd) * 0.35;
    const r = Math.max(0.015, radius + swell);
    for (let j = 0; j < ringVerts; j++) {
      const idx = i * ringVerts + j;
      vertex.fromBufferAttribute(pos, idx).sub(center).multiplyScalar(r).add(center);
      pos.setXYZ(idx, vertex.x, vertex.y, vertex.z);
    }
  }
  geom.computeVertexNormals();

  const tube = new THREE.Mesh(geom, mat);
  tube.castShadow = true;
  tube.receiveShadow = true;
  group.add(tube);

  const startCap = new THREE.Mesh(new THREE.SphereGeometry(rStart, rSeg, 12), mat);
  startCap.position.copy(points[0]);
  group.add(startCap);

  const endCap = new THREE.Mesh(new THREE.SphereGeometry(rEnd, rSeg, 12), mat);
  endCap.position.copy(points[points.length - 1]);
  group.add(endCap);

  parent.add(group);
  return group;
}

function addSphere(
  parent: THREE.Object3D,
  r: number,
  mat: THREE.Material,
  segs: Segs,
  pos?: [number, number, number],
  scale?: [number, number, number],
  rot?: [number, number, number],
): THREE.Mesh<THREE.SphereGeometry, THREE.Material> {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, segs.w, segs.h), mat);
  if (pos) m.position.set(pos[0], pos[1], pos[2]);
  if (scale) m.scale.set(scale[0], scale[1], scale[2]);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function addCapsule(
  parent: THREE.Object3D,
  r: number,
  len: number,
  mat: THREE.Material,
  segs: Segs,
  pos?: [number, number, number],
  rot?: [number, number, number],
  scale?: [number, number, number],
): THREE.Mesh<THREE.CapsuleGeometry, THREE.Material> {
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, segs.cap, segs.w), mat);
  if (pos) m.position.set(pos[0], pos[1], pos[2]);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  if (scale) m.scale.set(scale[0], scale[1], scale[2]);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function addRoundedCone(
  parent: THREE.Object3D,
  r: number,
  h: number,
  mat: THREE.Material,
  segs: Segs,
  pos?: [number, number, number],
  rot?: [number, number, number],
  scale?: [number, number, number],
): THREE.Mesh<THREE.ConeGeometry, THREE.Material> {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, segs.w), mat);
  if (pos) m.position.set(pos[0], pos[1], pos[2]);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  if (scale) m.scale.set(scale[0], scale[1], scale[2]);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/** Talking-Tom multi-layered soulful eye with sclera, iris, pupil, twin catchlights, eyelid & brow. */
function buildSoulfulEye(
  parent: THREE.Object3D,
  side: -1 | 1,
  pos: [number, number, number],
  opts: {
    radius: number;
    irisColor: string;
    lidColor: string;
    browColor: string;
    segs: Segs;
    scleraOnly?: boolean;
  },
): { eye: THREE.Group; eyelid: THREE.Group; brow: THREE.Object3D } {
  const { radius: r, irisColor, lidColor, browColor, segs } = opts;
  const scleraMat = makeGlossyMat(buddyClayColors.pureWhite);
  const irisMat = makeGlossyMat(irisColor);
  const pupilMat = makeGlossyMat(buddyClayColors.eyeBlack);
  const specMat = makeSpecDotMat();
  const lidMat = makePlushMat(lidColor, { clearcoat: 0.1 });
  const browMat = makePlushMat(browColor, { roughness: 0.7 });

  const eye = new THREE.Group();
  eye.position.set(pos[0], pos[1], pos[2]);
  // Slightly angled outward along cheek curvature
  eye.rotation.y = side * 0.12;

  // White sclera dome
  const sclera = new THREE.Mesh(new THREE.SphereGeometry(r, segs.w, segs.h), scleraMat);
  sclera.scale.set(1.0, 1.08, 0.72);
  eye.add(sclera);

  // Vibrant colored iris dome
  const iris = new THREE.Mesh(new THREE.SphereGeometry(r * 0.74, segs.w, segs.h), irisMat);
  iris.scale.set(1.0, 1.04, 0.34);
  iris.position.set(0, -r * 0.02, r * 0.56);
  eye.add(iris);

  // Deep glossy black pupil
  const pupil = new THREE.Mesh(new THREE.SphereGeometry(r * 0.5, 20, 16), pupilMat);
  pupil.scale.set(1.0, 1.04, 0.25);
  pupil.position.set(0, -r * 0.01, r * 0.72);
  eye.add(pupil);

  // Twin bright catchlights (Pixar / Talking Tom sparkle!) pulled slightly back so closed lids fully cover them.
  const specBig = new THREE.Mesh(new THREE.SphereGeometry(r * 0.2, 12, 10), specMat);
  specBig.position.set(-r * 0.26, r * 0.28, r * 0.77);
  eye.add(specBig);

  const specSmall = new THREE.Mesh(new THREE.SphereGeometry(r * 0.11, 10, 8), specMat);
  specSmall.position.set(r * 0.22, -r * 0.22, r * 0.77);
  eye.add(specSmall);

  // Animated upper eyelid dome + curved sleeping lash rim (fully covers iris/pupil/catchlights when closed)
  const eyelid = new THREE.Group();
  const lidGeom = new THREE.SphereGeometry(r * 1.15, segs.w, segs.h, 0, Math.PI * 2, 0, Math.PI * 0.72);
  const lidMesh = new THREE.Mesh(lidGeom, lidMat);
  lidMesh.scale.set(1.06, 1.12, 0.96);
  eyelid.add(lidMesh);

  const lashTheta = Math.PI * 0.72;
  const lashSin = Math.sin(lashTheta);
  const lashY = r * 1.15 * Math.cos(lashTheta) * 1.12;
  const lashPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 6; i++) {
    const phi = -Math.PI * 0.34 + (i / 6) * Math.PI * 0.68;
    lashPts.push(
      new THREE.Vector3(
        r * 1.16 * lashSin * 1.06 * Math.sin(phi),
        lashY,
        r * 1.16 * lashSin * 0.96 * Math.cos(phi),
      ),
    );
  }
  const lashArc = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lashPts), 14, Math.max(0.014, r * 0.085), 8, false),
    browMat,
  );
  eyelid.add(lashArc);

  // Rest position: tucked cleanly above the pupil/catchlights for 0.72π lid dome
  eyelid.rotation.x = -1.35;
  eye.add(eyelid);

  // Expressive sculpted eyebrow arc
  const browCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-r * 0.65, 0, 0),
    new THREE.Vector3(0, r * 0.22, r * 0.12),
    new THREE.Vector3(r * 0.65, 0.02, 0),
  ]);
  const brow = new THREE.Mesh(
    new THREE.TubeGeometry(browCurve, 12, Math.max(0.022, r * 0.16), 8, false),
    browMat,
  );
  brow.position.set(pos[0], pos[1] + r * 1.18, pos[2] + r * 0.36);
  brow.rotation.z = side * -0.14;
  brow.rotation.y = side * 0.14;

  parent.add(eye, brow);
  return { eye, eyelid, brow };
}

/** Openable Talking-Tom mouth pocket + cute pink 3D tongue + optional tiny smile teeth. */
function buildOpenableMouth(
  parent: THREE.Object3D,
  pos: [number, number, number],
  width: number,
  segs: Segs,
  opts?: { withTeeth?: boolean; withLipSmile?: boolean },
): THREE.Group {
  const cavityMat = new THREE.MeshStandardMaterial({
    color: buddyClayColors.mouth.cavity,
    roughness: 0.75,
  });
  const tongueMat = makeSmoothMat(buddyClayColors.mouth.tongue, { roughness: 0.35 });
  const lipMat = makePlushMat(buddyClayColors.mouth.lipLine, { roughness: 0.6 });

  // Always-visible gentle smile curve hugging the snout surface above the jaw pocket
  if (opts?.withLipSmile !== false) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-width * 0.9, 0.03, 0.005),
      new THREE.Vector3(-width * 0.32, -0.04, 0.008),
      new THREE.Vector3(0, 0.015, 0.016),
      new THREE.Vector3(width * 0.32, -0.04, 0.008),
      new THREE.Vector3(width * 0.9, 0.03, 0.005),
    ]);
    const smile = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.016, 8, false), lipMat);
    smile.position.set(pos[0], pos[1] + 0.035, pos[2] + 0.02);
    parent.add(smile);
  }

  // Animated openable mouth group (scale.y 0.08 at rest -> 1.0 talking/laughing/eating!)
  const jaw = new THREE.Group();
  jaw.position.set(pos[0], pos[1], pos[2]);
  jaw.scale.set(1, 0.08, 1);

  const cavity = new THREE.Mesh(new THREE.SphereGeometry(width * 0.7, segs.w, 16), cavityMat);
  cavity.scale.set(1.15, 0.85, 0.45);
  jaw.add(cavity);

  const tongue = new THREE.Mesh(new THREE.SphereGeometry(width * 0.46, 16, 12), tongueMat);
  tongue.position.set(0, -width * 0.24, width * 0.16);
  tongue.scale.set(1.1, 0.55, 0.7);
  jaw.add(tongue);

  if (opts?.withTeeth) {
    const toothMat = makeSmoothMat(buddyClayColors.mouth.tooth);
    addSphere(jaw, width * 0.16, toothMat, segs, [-width * 0.24, width * 0.32, width * 0.24], [0.85, 1.0, 0.4]);
    addSphere(jaw, width * 0.16, toothMat, segs, [width * 0.24, width * 0.32, width * 0.24], [0.85, 1.0, 0.4]);
  }

  parent.add(jaw);
  return jaw;
}

/** Articulated outstretched baby-animal arm with contrasting mitten paw + pink toe beans. */
function buildArticulatedArm(
  side: -1 | 1,
  shoulderPos: [number, number, number],
  furMat: THREE.Material,
  pawMat: THREE.Material,
  segs: Segs,
  opts?: { length?: number; radius?: number; padColor?: string },
): THREE.Group {
  const len = opts?.length ?? 0.36;
  const r = opts?.radius ?? 0.115;
  const padMat = makeSmoothMat(opts?.padColor ?? buddyClayColors.pawPadPink, { roughness: 0.45 });

  const arm = new THREE.Group();
  arm.position.set(shoulderPos[0], shoulderPos[1], shoulderPos[2]);
  // Positive Z-tilt on right (+1) and negative on left (-1) swings arms cleanly outward!
  arm.rotation.z = side * 0.34;
  arm.rotation.x = -0.1;

  addTaperedCurveMesh(
    arm,
    [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(side * 0.08, -len * 0.52, 0.08),
      new THREE.Vector3(side * 0.12, -len, 0.16),
    ],
    r,
    r * 0.92,
    furMat,
    segs,
  );

  // Sculpted mitten hand cleanly outside the torso silhouette
  const hand = addSphere(arm, r * 1.12, pawMat, segs, [side * 0.12, -len - 0.03, 0.18], [1.0, 0.92, 1.1]);
  // Tiny pink palm bean + 3 finger beans facing front/inward
  addSphere(hand, r * 0.42, padMat, segs, [0, -r * 0.18, r * 0.88], [1.1, 0.8, 0.3]);
  addSphere(hand, r * 0.2, padMat, segs, [-r * 0.42, r * 0.25, r * 0.86], [1, 1, 0.4]);
  addSphere(hand, r * 0.2, padMat, segs, [0, r * 0.38, r * 0.88], [1, 1, 0.4]);
  addSphere(hand, r * 0.2, padMat, segs, [r * 0.42, r * 0.25, r * 0.86], [1, 1, 0.4]);

  tagHitZone(arm, 'paws');
  return arm;
}

/** Planted cute baby-animal leg & foot resting cleanly on y = 0. */
function buildPlantedLeg(
  side: -1 | 1,
  hipX: number,
  furMat: THREE.Material,
  pawMat: THREE.Material,
  segs: Segs,
  opts?: { footLength?: number; footWidth?: number; padColor?: string },
): THREE.Group {
  const fLen = opts?.footLength ?? 1.4;
  const fWid = opts?.footWidth ?? 1.12;
  const padMat = makeSmoothMat(opts?.padColor ?? buddyClayColors.pawPadPink, { roughness: 0.45 });

  const leg = new THREE.Group();
  leg.position.set(side * hipX, 0.24, 0.02);

  addCapsule(leg, 0.135, 0.16, furMat, segs, [0, -0.06, 0]);
  const foot = addSphere(leg, 0.165, pawMat, segs, [0, -0.17, 0.11], [fWid, 0.48, fLen]);
  addSphere(foot, 0.036, padMat, segs, [-0.075, 0.02, 0.145]);
  addSphere(foot, 0.036, padMat, segs, [0, 0.03, 0.16]);
  addSphere(foot, 0.036, padMat, segs, [0.075, 0.02, 0.145]);

  tagHitZone(leg, 'paws');
  return leg;
}

function addCheekBlush(
  parent: THREE.Object3D,
  color: string,
  x: number,
  y: number,
  z: number,
  r: number,
  opacity: number,
  segs: Segs,
): { cheekL: THREE.Mesh; cheekR: THREE.Mesh } {
  const mat = makePlushMat(color, {
    transparent: true,
    opacity,
    roughness: 0.9,
    clearcoat: 0.05,
  });
  const cheekL = addSphere(parent, r, mat, segs, [-x, y, z], [1.2, 0.78, 0.3], [0, -0.32, 0]);
  const cheekR = addSphere(parent, r, mat, segs, [x, y, z], [1.2, 0.78, 0.3], [0, 0.32, 0]);
  return { cheekL, cheekR };
}

/** Cute 3D heart shape used for floating petting/care particles. */
function createHeartGeometry(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0.04);
  s.bezierCurveTo(0, 0.1, -0.09, 0.1, -0.09, 0.02);
  s.bezierCurveTo(-0.09, -0.04, 0, -0.08, 0, -0.12);
  s.bezierCurveTo(0, -0.08, 0.09, -0.04, 0.09, 0.02);
  s.bezierCurveTo(0.09, 0.1, 0, 0.1, 0, 0.04);
  return new THREE.ExtrudeGeometry(s, {
    depth: 0.045,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.014,
    bevelThickness: 0.014,
  });
}

function buildStageExtras(
  root: THREE.Group,
  segs: Segs,
  auraColor?: string,
): {
  confettiGroup: THREE.Group;
  heartsGroup: THREE.Group;
  zzzGroup: THREE.Group;
  auraPedestal: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
} {
  const st = buddyClayColors.stage;
  // Warm two-tier wooden playroom turntable pedestal
  const rimMat = makePlushMat(st.woodRim, { roughness: 0.55, clearcoat: 0.25 });
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.12, 0.08, segs.w + 8), rimMat);
  rim.position.set(0, -0.05, 0);
  rim.receiveShadow = true;
  root.add(rim);

  const pedestalMat = new THREE.MeshStandardMaterial({
    color: auraColor ?? st.woodPedestal,
    emissive: auraColor ?? st.woodPedestal,
    emissiveIntensity: auraColor ? 0.22 : 0.04,
    roughness: 0.58,
    metalness: 0.05,
  });
  const auraPedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.98, 1.02, 0.055, segs.w + 8),
    pedestalMat,
  );
  auraPedestal.position.set(0, -0.018, 0);
  auraPedestal.receiveShadow = true;
  root.add(auraPedestal);

  // Soft radial ambient-occlusion contact shadow right under feet
  const shadowMat = new THREE.MeshBasicMaterial({
    map: getContactShadowTexture(),
    transparent: true,
    depthWrite: false,
  });
  const contactShadow = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 1.4), shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.set(0, 0.012, 0.02);
  root.add(contactShadow);

  // Celebratory confetti spheres
  const confettiGroup = new THREE.Group();
  confettiGroup.name = 'confettiGroup';
  confettiGroup.visible = false;
  buddyClayColors.confetti.forEach((col, i) => {
    const angle = (i / buddyClayColors.confetti.length) * Math.PI * 2;
    const mat = makeSmoothMat(col, { emissive: col, emissiveIntensity: 0.35 });
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), mat);
    p.position.set(Math.cos(angle) * 0.92, 1.35 + (i % 3) * 0.24, Math.sin(angle) * 0.65);
    confettiGroup.add(p);
  });
  root.add(confettiGroup);

  // Floating 3D hearts for head pats & Care action
  const heartsGroup = new THREE.Group();
  heartsGroup.name = 'heartsGroup';
  heartsGroup.visible = false;
  const heartGeom = createHeartGeometry();
  const heartMat = makeSmoothMat(st.heartPink, {
    emissive: st.heartPink,
    emissiveIntensity: 0.32,
  });
  const heartCoords: [number, number, number][] = [
    [-0.58, 1.72, 0.32],
    [0.58, 1.66, 0.28],
    [-0.3, 2.02, 0.2],
    [0.34, 2.08, 0.16],
    [0, 2.22, 0.24],
  ];
  for (const [hx, hy, hz] of heartCoords) {
    const hm = new THREE.Mesh(heartGeom, heartMat);
    hm.position.set(hx, hy, hz);
    hm.scale.setScalar(0.95);
    heartsGroup.add(hm);
  }
  root.add(heartsGroup);

  // Floating moon-gold & lavender dream bubbles shown during cozy Nap mode
  const zzzGroup = new THREE.Group();
  zzzGroup.name = 'zzzGroup';
  zzzGroup.visible = false;
  const moonMat = makeSmoothMat(st.napMoonGold, {
    emissive: st.napMoonGold,
    emissiveIntensity: 0.45,
  });
  const bubbleMat = makeSmoothMat(st.napBubbleLavender, {
    emissive: st.napBubbleLavender,
    emissiveIntensity: 0.35,
  });
  const zzzSpecs: [number, number, number, number, THREE.Material][] = [
    [0.44, 1.95, 0.24, 0.055, bubbleMat],
    [0.56, 2.08, 0.2, 0.075, moonMat],
    [0.68, 2.22, 0.16, 0.095, bubbleMat],
    [0.82, 2.35, 0.12, 0.115, moonMat],
  ];
  for (const [zx, zy, zz, zr, zm] of zzzSpecs) {
    const orb = new THREE.Mesh(new THREE.SphereGeometry(zr, 16, 12), zm);
    orb.position.set(zx, zy, zz);
    zzzGroup.add(orb);
  }
  root.add(zzzGroup);

  return { confettiGroup, heartsGroup, zzzGroup, auraPedestal };
}

const HAT_OFFSET: Record<CharacterId, number> = {
  jiggy: 0.56,
  barnaby: 0.52,
  mochi: 0.54,
  surya: 0.52,
  hoppy: 0.48,
  gaju: 0.56,
  rexy: 0.48,
  coco: 0.58,
  ollie: 0.62,
  pip: 0.52,
};

/** Attaches equipped wardrobe hats & outfits directly onto the 3D rig so changes render live! */
function buildWardrobeAccessories(
  root: THREE.Group,
  head: THREE.Object3D | null,
  characterId: CharacterId,
  equipped: BuddyLoadout | undefined,
  segs: Segs,
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'wardrobeGroup';
  if (!equipped) {
    root.add(group);
    return group;
  }
  const wc = buddyClayColors.wardrobe3d;

  if (head && equipped.hat && equipped.hat !== 'none') {
    const hat = new THREE.Group();
    hat.position.set(0, HAT_OFFSET[characterId] ?? 0.56, 0.02);

    switch (equipped.hat) {
      case 'explorer-cap': {
        const capMat = makePlushMat(wc.explorerCap);
        const brimMat = makePlushMat(wc.explorerBrim);
        addSphere(hat, 0.42, capMat, segs, [0, 0, 0], [1.05, 0.58, 1.05]);
        addSphere(hat, 0.38, brimMat, segs, [0, -0.08, 0.28], [1.0, 0.16, 0.72]);
        break;
      }
      case 'wonder-crown': {
        const gold = makeSmoothMat(wc.wonderCrown, { metalness: 0.65, roughness: 0.22 });
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.05, 12, segs.w), gold);
        band.rotation.x = Math.PI / 2;
        hat.add(band);
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          addRoundedCone(hat, 0.08, 0.22, gold, segs, [Math.cos(a) * 0.31, 0.12, Math.sin(a) * 0.31]);
        }
        addSphere(hat, 0.055, makeGlossyMat(wc.crownGemRed), segs, [0, 0.02, 0.36]);
        addSphere(hat, 0.045, makeGlossyMat(wc.crownGemBlue), segs, [-0.22, 0.02, 0.28]);
        addSphere(hat, 0.045, makeGlossyMat(wc.crownGemBlue), segs, [0.22, 0.02, 0.28]);
        break;
      }
      case 'rainbow-beanie': {
        const b1 = makePlushMat(wc.beanieBand);
        const b2 = makePlushMat(wc.beanieMid);
        const b3 = makePlushMat(wc.beanieTop);
        const pom = makePlushMat(wc.beaniePom);
        addSphere(hat, 0.43, b1, segs, [0, -0.04, -0.02], [1.06, 0.4, 1.06]);
        addSphere(hat, 0.39, b2, segs, [0, 0.08, -0.02], [1.02, 0.42, 1.02]);
        addSphere(hat, 0.31, b3, segs, [0, 0.2, -0.02], [1.0, 0.48, 1.0]);
        addSphere(hat, 0.11, pom, segs, [0, 0.38, -0.02]);
        break;
      }
      case 'space-helmet': {
        const ringMat = makeSmoothMat(wc.helmetRing, { metalness: 0.45, roughness: 0.2 });
        const glassMat = new THREE.MeshPhysicalMaterial({
          color: wc.helmetGlass,
          transparent: true,
          opacity: 0.24,
          roughness: 0.06,
          clearcoat: 1.0,
        });
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.055, 14, segs.w), ringMat);
        ring.position.set(0, -0.96, 0);
        ring.rotation.x = Math.PI / 2;
        hat.add(ring);
        addSphere(hat, 0.72, glassMat, segs, [0, -0.52, 0]);
        break;
      }
    }
    head.add(hat);
  }

  if (equipped.outfit && equipped.outfit !== 'none') {
    switch (equipped.outfit) {
      case 'star-cape':
      case 'galaxy-cape': {
        const capeMat = makePlushMat(wc.starCape, { side: THREE.DoubleSide });
        const trimMat = makeSmoothMat(wc.starCapeTrim, { metalness: 0.45 });
        const clasp = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 12, segs.w), trimMat);
        clasp.position.set(0, 0.96, 0);
        clasp.rotation.x = Math.PI / 2;
        group.add(clasp);
        // Sculpted flowing cape draping behind the back (looks amazing from 180°!)
        const capeGeom = new THREE.CylinderGeometry(0.28, 0.62, 0.78, 20, 4, true, Math.PI * 0.58, Math.PI * 0.84);
        const cape = new THREE.Mesh(capeGeom, capeMat);
        cape.position.set(0, 0.56, -0.14);
        cape.rotation.x = -0.22;
        group.add(cape);
        addSphere(group, 0.065, trimMat, segs, [0, 0.94, 0.34]);
        break;
      }
      case 'ranger-vest': {
        const vestMat = makePlushMat(wc.rangerVest);
        const badgeMat = makeSmoothMat(wc.rangerBadge, { metalness: 0.5 });
        const sash = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.05, 12, segs.w), vestMat);
        sash.position.set(0, 0.66, 0.04);
        sash.rotation.set(Math.PI / 2 - 0.55, 0.3, 0.52);
        group.add(sash);
        addSphere(group, 0.07, badgeMat, segs, [0.16, 0.74, 0.42]);
        break;
      }
      case 'painter-smock': {
        const smockMat = makePlushMat(wc.painterSmock);
        const dotMat = makeSmoothMat(wc.painterDot);
        const collar = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.065, 12, segs.w), smockMat);
        collar.position.set(0, 0.92, 0.02);
        collar.rotation.x = Math.PI / 2;
        group.add(collar);
        addSphere(group, 0.05, dotMat, segs, [-0.18, 0.9, 0.33]);
        addSphere(group, 0.05, dotMat, segs, [0.18, 0.9, 0.33]);
        break;
      }
      case 'galaxy-suit': {
        const ringMat = makeSmoothMat(wc.galaxyGlow, {
          emissive: wc.galaxyGlow,
          emissiveIntensity: 0.35,
          metalness: 0.5,
        });
        const halo = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.042, 12, segs.w), ringMat);
        halo.position.set(0, 0.88, 0);
        halo.rotation.x = Math.PI / 2;
        group.add(halo);
        break;
      }
    }
  }

  root.add(group);
  return group;
}

function buildJiggy(root: THREE.Group, refs: BuddyRefs, segs: Segs): void {
  const c = buddyClayColors.jiggy;
  const fur = makePlushMat(c.primary);
  const cream = makePlushMat(c.cream);
  const dark = makeGlossyMat(c.darkTip);
  const sparkMat = makeSmoothMat(c.accent, { emissive: c.accent, emissiveIntensity: 1.05 });

  // Sculpted pear body + fluffy multi-layer cream chest ruff & belly
  const body = new THREE.Mesh(createPearTorsoGeometry(segs, { widthScale: 0.96, depthScale: 0.95 }), fur);
  body.position.set(0, 0.16, 0);
  body.castShadow = true;
  root.add(body);
  refs.body = body;
  tagHitZone(body, 'belly');

  const belly = addSphere(root, 0.36, cream, segs, [0, 0.52, 0.36], [0.95, 1.08, 0.62]);
  // Fluffy chest ruff tufts
  addSphere(belly, 0.135, cream, segs, [0, 0.28, 0.16]);
  addSphere(belly, 0.12, cream, segs, [-0.14, 0.2, 0.15]);
  addSphere(belly, 0.12, cream, segs, [0.14, 0.2, 0.15]);
  tagHitZone(belly, 'belly');

  // Outstretched expressive arms & planted fox feet
  refs.pawL = buildArticulatedArm(-1, [-0.36, 0.86, 0.04], fur, cream, segs);
  refs.pawR = buildArticulatedArm(1, [0.36, 0.86, 0.04], fur, cream, segs);
  refs.legL = buildPlantedLeg(-1, 0.21, fur, dark, segs, { footLength: 1.38 });
  refs.legR = buildPlantedLeg(1, 0.21, fur, dark, segs, { footLength: 1.38 });
  root.add(refs.pawL, refs.pawR, refs.legL, refs.legR);

  // Lush S-curved 3D bushy fox tail with big sculpted cream tip (gorgeous from 90° & 180°!)
  const tail = new THREE.Group();
  tail.position.set(0, 0.36, -0.34);
  addTaperedCurveMesh(
    tail,
    [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.04, 0.08, -0.32),
      new THREE.Vector3(0.12, 0.36, -0.52),
      new THREE.Vector3(0.06, 0.64, -0.44),
    ],
    0.16,
    0.25,
    fur,
    segs,
  );
  addSphere(tail, 0.24, cream, segs, [0.05, 0.72, -0.4], [0.95, 1.25, 0.95], [0.35, 0, 0]);
  tagHitZone(tail, 'tail');
  root.add(tail);
  refs.tail = tail;

  // Sculpted head with cute side cheek ruffs
  const head = new THREE.Group();
  head.position.set(0, 1.44, 0.02);
  const headMesh = new THREE.Mesh(createSculptedHeadGeometry(0.58, segs, { width: 1.12, cheekPuff: 0.14 }), fur);
  headMesh.castShadow = true;
  head.add(headMesh);
  // Fox fluffy side cheek tufts tucked snugly into the head contour
  addSphere(head, 0.18, fur, segs, [-0.52, -0.14, 0.14], [1.05, 0.72, 0.85], [0, 0.2, 0.22]);
  addSphere(head, 0.18, fur, segs, [0.52, -0.14, 0.14], [1.05, 0.72, 0.85], [0, -0.2, -0.22]);
  addSphere(head, 0.13, cream, segs, [-0.5, -0.18, 0.21], [1.0, 0.65, 0.7]);
  addSphere(head, 0.13, cream, segs, [0.5, -0.18, 0.21], [1.0, 0.65, 0.7]);

  const snout = addSphere(head, 0.24, cream, segs, [0, -0.14, 0.48], [1.22, 0.82, 1.05]);
  refs.snout = snout;
  addSphere(head, 0.072, dark, segs, [0, -0.06, 0.73], [1.15, 0.85, 0.9]);
  refs.jaw = buildOpenableMouth(head, [0, -0.22, 0.7], 0.115, segs);

  const eyeL = buildSoulfulEye(head, -1, [-0.24, 0.1, 0.48], {
    radius: 0.135,
    irisColor: buddyClayColors.eyes.jiggy,
    lidColor: c.primary,
    browColor: c.darkTip,
    segs,
  });
  const eyeR = buildSoulfulEye(head, 1, [0.24, 0.1, 0.48], {
    radius: 0.135,
    irisColor: buddyClayColors.eyes.jiggy,
    lidColor: c.primary,
    browColor: c.darkTip,
    segs,
  });
  refs.eyeL = eyeL.eye;
  refs.eyeR = eyeR.eye;
  refs.eyelidL = eyeL.eyelid;
  refs.eyelidR = eyeR.eyelid;
  refs.browL = eyeL.brow;
  refs.browR = eyeR.brow;

  const cheeks = addCheekBlush(head, c.blush, 0.42, -0.09, 0.42, 0.095, 0.58, segs);
  refs.cheekL = cheeks.cheekL;
  refs.cheekR = cheeks.cheekR;
  tagHitZone(head, 'head');

  // Sculpted tall fox ears with plush cream interior & dark velvet tips
  const makeEar = (side: -1 | 1) => {
    const g = new THREE.Group();
    g.position.set(side * 0.34, 0.46, -0.04);
    g.rotation.z = side * -0.24;
    addRoundedCone(g, 0.23, 0.62, fur, segs, [0, 0.24, 0], [0.06, 0, 0], [1, 1, 0.72]);
    addRoundedCone(g, 0.135, 0.4, cream, segs, [0, 0.2, 0.06], [0.06, 0, 0], [1, 1, 0.5]);
    addSphere(g, 0.068, dark, segs, [0, 0.48, 0.02], [1, 1.15, 0.85]);
    tagHitZone(g, 'ears');
    return g;
  };
  refs.earL = makeEar(-1);
  refs.earR = makeEar(1);
  head.add(refs.earL, refs.earR);

  // Signature golden spark crown tuft
  const sparkGroup = new THREE.Group();
  sparkGroup.position.set(0, 0.56, 0.14);
  const mainSpark = new THREE.Mesh(new THREE.SphereGeometry(0.115, segs.w, segs.h), sparkMat);
  mainSpark.position.set(0, 0.06, 0);
  sparkGroup.add(mainSpark);
  addSphere(sparkGroup, 0.075, sparkMat, segs, [-0.09, 0.18, 0.02]);
  addSphere(sparkGroup, 0.06, sparkMat, segs, [0.09, 0.19, -0.01]);
  tagHitZone(sparkGroup, 'head');
  head.add(sparkGroup);
  refs.sparkTuft = mainSpark;
  refs.sparkGroup = sparkGroup;

  root.add(head);
  refs.head = head;
}

function buildBarnaby(root: THREE.Group, refs: BuddyRefs, segs: Segs): void {
  const c = buddyClayColors.barnaby;
  const fur = makePlushMat(c.primary);
  const cream = makePlushMat(c.cream);
  const stitch = makePlushMat(c.accent, { roughness: 0.9, clearcoat: 0.05 });
  const noseMat = makeGlossyMat(c.nose);

  const body = new THREE.Mesh(createPearTorsoGeometry(segs, { widthScale: 1.08, depthScale: 1.02, bellyBulge: 0.1 }), fur);
  body.position.set(0, 0.16, 0);
  body.castShadow = true;
  root.add(body);
  refs.body = body;
  tagHitZone(body, 'belly');

  const belly = addSphere(root, 0.4, cream, segs, [0, 0.51, 0.39], [0.96, 1.06, 0.62]);
  for (let i = 0; i < 4; i++) {
    addCapsule(root, 0.018, 0.065, stitch, segs, [0, 0.33 + i * 0.13, 0.62]);
  }
  // Back seam stitches visible when rotated 180°!
  for (let i = 0; i < 4; i++) {
    addCapsule(root, 0.018, 0.065, stitch, segs, [0, 0.34 + i * 0.13, -0.45]);
  }
  tagHitZone(belly, 'belly');

  refs.pawL = buildArticulatedArm(-1, [-0.42, 0.84, 0.04], fur, fur, segs, { radius: 0.13, padColor: c.cream });
  refs.pawR = buildArticulatedArm(1, [0.42, 0.84, 0.04], fur, fur, segs, { radius: 0.13, padColor: c.cream });
  refs.legL = buildPlantedLeg(-1, 0.24, fur, fur, segs, { footWidth: 1.2, footLength: 1.32, padColor: c.cream });
  refs.legR = buildPlantedLeg(1, 0.24, fur, fur, segs, { footWidth: 1.2, footLength: 1.32, padColor: c.cream });
  root.add(refs.pawL, refs.pawR, refs.legL, refs.legR);

  const tail = new THREE.Group();
  tail.position.set(0, 0.32, -0.45);
  addSphere(tail, 0.16, fur, segs, [0, 0, -0.04]);
  tagHitZone(tail, 'tail');
  root.add(tail);
  refs.tail = tail;

  const head = new THREE.Group();
  head.position.set(0, 1.44, 0.02);
  const headMesh = new THREE.Mesh(createSculptedHeadGeometry(0.6, segs, { width: 1.1, cheekPuff: 0.12 }), fur);
  headMesh.castShadow = true;
  head.add(headMesh);
  refs.snout = addSphere(head, 0.26, cream, segs, [0, -0.14, 0.5], [1.14, 0.88, 0.96]);
  addSphere(head, 0.088, noseMat, segs, [0, -0.06, 0.75], [1.15, 0.85, 0.85]);
  refs.jaw = buildOpenableMouth(head, [0, -0.22, 0.72], 0.12, segs);

  addCapsule(head, 0.018, 0.07, stitch, segs, [0, 0.44, 0.4], [0.55, 0, 0]);
  addCapsule(head, 0.018, 0.07, stitch, segs, [0, 0.56, 0.22], [1.05, 0, 0]);

  const eyeL = buildSoulfulEye(head, -1, [-0.24, 0.11, 0.49], {
    radius: 0.13,
    irisColor: buddyClayColors.eyes.barnaby,
    lidColor: c.primary,
    browColor: c.nose,
    segs,
  });
  const eyeR = buildSoulfulEye(head, 1, [0.24, 0.11, 0.49], {
    radius: 0.13,
    irisColor: buddyClayColors.eyes.barnaby,
    lidColor: c.primary,
    browColor: c.nose,
    segs,
  });
  refs.eyeL = eyeL.eye;
  refs.eyeR = eyeR.eye;
  refs.eyelidL = eyeL.eyelid;
  refs.eyelidR = eyeR.eyelid;
  refs.browL = eyeL.brow;
  refs.browR = eyeR.brow;
  const cheeks = addCheekBlush(head, c.blush, 0.42, -0.06, 0.42, 0.105, 0.52, segs);
  refs.cheekL = cheeks.cheekL;
  refs.cheekR = cheeks.cheekR;
  tagHitZone(head, 'head');

  const makeEar = (side: -1 | 1) => {
    const g = new THREE.Group();
    g.position.set(side * 0.44, 0.48, -0.04);
    addSphere(g, 0.21, fur, segs, [0, 0, 0], [1, 1, 0.68]);
    addSphere(g, 0.125, cream, segs, [0, 0, 0.09], [1, 1, 0.45]);
    tagHitZone(g, 'ears');
    return g;
  };
  refs.earL = makeEar(-1);
  refs.earR = makeEar(1);
  head.add(refs.earL, refs.earR);

  root.add(head);
  refs.head = head;
}

function buildMochi(root: THREE.Group, refs: BuddyRefs, segs: Segs): void {
  const c = buddyClayColors.mochi;
  const cream = makePlushMat(c.primary);
  const charcoal = makePlushMat(c.charcoal);
  const scarfMat = makePlushMat(c.accent, { sheen: 0.85, roughness: 0.85 });
  const noseMat = makeGlossyMat(c.charcoal);

  const body = new THREE.Mesh(createPearTorsoGeometry(segs, { widthScale: 1.08, depthScale: 1.0, bellyBulge: 0.1 }), cream);
  body.position.set(0, 0.16, 0);
  body.castShadow = true;
  root.add(body);
  refs.body = body;
  tagHitZone(body, 'belly');

  // Full 360° black panda shoulder band wrapping chest & upper back
  const shoulder = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.14, 16, segs.w), charcoal);
  shoulder.position.set(0, 0.82, 0);
  shoulder.rotation.x = Math.PI / 2;
  shoulder.scale.set(1.12, 0.96, 1.05);
  root.add(shoulder);

  refs.pawL = buildArticulatedArm(-1, [-0.42, 0.86, 0.04], charcoal, charcoal, segs, { radius: 0.125, padColor: c.primary });
  refs.pawR = buildArticulatedArm(1, [0.42, 0.86, 0.04], charcoal, charcoal, segs, { radius: 0.125, padColor: c.primary });
  refs.legL = buildPlantedLeg(-1, 0.23, charcoal, charcoal, segs, { footWidth: 1.18, footLength: 1.32, padColor: c.primary });
  refs.legR = buildPlantedLeg(1, 0.23, charcoal, charcoal, segs, { footWidth: 1.18, footLength: 1.32, padColor: c.primary });
  root.add(refs.pawL, refs.pawR, refs.legL, refs.legR);

  // Cozy 3D sky-blue scarf wrapping 360° around neck with front knot + fluttering tips
  const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.09, 16, segs.w), scarfMat);
  scarfRing.position.set(0, 0.96, 0);
  scarfRing.rotation.x = Math.PI / 2;
  root.add(scarfRing);
  addSphere(root, 0.11, scarfMat, segs, [0, 0.93, 0.39], [1.2, 0.9, 0.9]);

  const scarfTipL = new THREE.Group();
  scarfTipL.position.set(-0.12, 0.9, 0.41);
  addCapsule(scarfTipL, 0.08, 0.38, scarfMat, segs, [-0.04, -0.2, 0.05], [0.22, 0, 0.16]);
  root.add(scarfTipL);
  refs.scarfTipL = scarfTipL;

  const scarfTipR = new THREE.Group();
  scarfTipR.position.set(0.12, 0.9, 0.41);
  addCapsule(scarfTipR, 0.08, 0.32, scarfMat, segs, [0.04, -0.17, 0.06], [0.26, 0, -0.18]);
  root.add(scarfTipR);
  refs.scarfTipR = scarfTipR;

  const tail = new THREE.Group();
  tail.position.set(0, 0.34, -0.46);
  addSphere(tail, 0.15, charcoal, segs, [0, 0, -0.04]);
  tagHitZone(tail, 'tail');
  root.add(tail);
  refs.tail = tail;

  const head = new THREE.Group();
  head.position.set(0, 1.46, 0.02);
  const headMesh = new THREE.Mesh(createSculptedHeadGeometry(0.6, segs, { width: 1.1, cheekPuff: 0.13 }), cream);
  headMesh.castShadow = true;
  head.add(headMesh);

  // Tilted signature panda eye-patches
  addSphere(head, 0.19, charcoal, segs, [-0.23, 0.11, 0.46], [1.24, 1.08, 0.42], [0, -0.12, 0.36]);
  addSphere(head, 0.19, charcoal, segs, [0.23, 0.11, 0.46], [1.24, 1.08, 0.42], [0, 0.12, -0.36]);

  const eyeL = buildSoulfulEye(head, -1, [-0.23, 0.11, 0.51], {
    radius: 0.115,
    irisColor: buddyClayColors.eyes.mochi,
    lidColor: c.charcoal,
    browColor: c.charcoal,
    segs,
  });
  const eyeR = buildSoulfulEye(head, 1, [0.23, 0.11, 0.51], {
    radius: 0.115,
    irisColor: buddyClayColors.eyes.mochi,
    lidColor: c.charcoal,
    browColor: c.charcoal,
    segs,
  });
  refs.eyeL = eyeL.eye;
  refs.eyeR = eyeR.eye;
  refs.eyelidL = eyeL.eyelid;
  refs.eyelidR = eyeR.eyelid;
  refs.browL = eyeL.brow;
  refs.browR = eyeR.brow;

  refs.snout = addSphere(head, 0.22, cream, segs, [0, -0.16, 0.5], [1.14, 0.86, 0.94]);
  addSphere(head, 0.072, noseMat, segs, [0, -0.09, 0.71], [1.18, 0.85, 0.8]);
  refs.jaw = buildOpenableMouth(head, [0, -0.23, 0.68], 0.11, segs);
  const cheeks = addCheekBlush(head, c.blush, 0.43, -0.07, 0.41, 0.095, 0.55, segs);
  refs.cheekL = cheeks.cheekL;
  refs.cheekR = cheeks.cheekR;
  tagHitZone(head, 'head');

  const earL = new THREE.Group();
  earL.position.set(-0.44, 0.5, -0.04);
  addSphere(earL, 0.2, charcoal, segs, [0, 0, 0], [1, 1, 0.7]);
  tagHitZone(earL, 'ears');
  const earR = new THREE.Group();
  earR.position.set(0.44, 0.5, -0.04);
  addSphere(earR, 0.2, charcoal, segs, [0, 0, 0], [1, 1, 0.7]);
  tagHitZone(earR, 'ears');
  head.add(earL, earR);
  refs.earL = earL;
  refs.earR = earR;

  root.add(head);
  refs.head = head;
}

function buildSurya(root: THREE.Group, refs: BuddyRefs, segs: Segs): void {
  const c = buddyClayColors.surya;
  const yellow = makePlushMat(c.primary);
  const maneMat = makePlushMat(c.accent, { sheen: 0.72 });
  const cream = makePlushMat(c.cream);
  const noseMat = makeGlossyMat(c.nose);

  const body = new THREE.Mesh(createPearTorsoGeometry(segs, { widthScale: 0.98, depthScale: 0.96 }), yellow);
  body.position.set(0, 0.16, 0);
  body.castShadow = true;
  root.add(body);
  refs.body = body;
  tagHitZone(body, 'belly');

  const belly = addSphere(root, 0.36, cream, segs, [0, 0.52, 0.36], [0.95, 1.08, 0.62]);
  tagHitZone(belly, 'belly');

  refs.pawL = buildArticulatedArm(-1, [-0.36, 0.85, 0.04], yellow, cream, segs);
  refs.pawR = buildArticulatedArm(1, [0.36, 0.85, 0.04], yellow, cream, segs);
  refs.legL = buildPlantedLeg(-1, 0.22, yellow, cream, segs, { footLength: 1.35 });
  refs.legR = buildPlantedLeg(1, 0.22, yellow, cream, segs, { footLength: 1.35 });
  root.add(refs.pawL, refs.pawR, refs.legL, refs.legR);

  // Sweeping curved lion tail with teardrop orange tuft
  const tail = new THREE.Group();
  tail.position.set(0, 0.36, -0.34);
  addTaperedCurveMesh(
    tail,
    [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.08, 0.04, -0.32),
      new THREE.Vector3(0.18, 0.28, -0.52),
      new THREE.Vector3(0.1, 0.54, -0.46),
    ],
    0.08,
    0.055,
    yellow,
    segs,
  );
  addSphere(tail, 0.17, maneMat, segs, [0.08, 0.62, -0.43], [0.95, 1.25, 0.95]);
  tagHitZone(tail, 'tail');
  root.add(tail);
  refs.tail = tail;

  const head = new THREE.Group();
  head.position.set(0, 1.44, 0.02);

  // Lush 360° double-layered sculpted lion mane (front ring + full rounded back crown!)
  const mane = new THREE.Group();
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const stagger = (i % 2 === 0 ? 1 : -1) * 0.06;
    addSphere(mane, 0.26, maneMat, segs, [Math.cos(a) * 0.55, Math.sin(a) * 0.53 + 0.03, -0.1 + stagger], [1.0, 0.92, 0.92]);
  }
  // Full lush back-of-head mane dome so 180° back view is rich & adorable
  addSphere(mane, 0.6, maneMat, segs, [0, 0.04, -0.2], [1.02, 1.0, 0.88]);
  head.add(mane);
  refs.mane = mane;

  const headMesh = new THREE.Mesh(createSculptedHeadGeometry(0.56, segs, { width: 1.06, cheekPuff: 0.11 }), yellow);
  headMesh.castShadow = true;
  head.add(headMesh);
  refs.snout = addSphere(head, 0.25, cream, segs, [0, -0.14, 0.48], [1.18, 0.85, 0.94]);
  addSphere(head, 0.08, noseMat, segs, [0, -0.07, 0.72], [1.2, 0.85, 0.85]);
  refs.jaw = buildOpenableMouth(head, [0, -0.22, 0.69], 0.115, segs);

  const eyeL = buildSoulfulEye(head, -1, [-0.23, 0.11, 0.47], {
    radius: 0.13,
    irisColor: buddyClayColors.eyes.surya,
    lidColor: c.primary,
    browColor: c.nose,
    segs,
  });
  const eyeR = buildSoulfulEye(head, 1, [0.23, 0.11, 0.47], {
    radius: 0.13,
    irisColor: buddyClayColors.eyes.surya,
    lidColor: c.primary,
    browColor: c.nose,
    segs,
  });
  refs.eyeL = eyeL.eye;
  refs.eyeR = eyeR.eye;
  refs.eyelidL = eyeL.eyelid;
  refs.eyelidR = eyeR.eyelid;
  refs.browL = eyeL.brow;
  refs.browR = eyeR.brow;
  const cheeks = addCheekBlush(head, c.blush, 0.4, -0.06, 0.42, 0.095, 0.55, segs);
  refs.cheekL = cheeks.cheekL;
  refs.cheekR = cheeks.cheekR;
  tagHitZone(head, 'head');

  const makeEar = (side: -1 | 1) => {
    const g = new THREE.Group();
    g.position.set(side * 0.42, 0.43, 0.1);
    addSphere(g, 0.16, yellow, segs, [0, 0, 0], [1, 1, 0.65]);
    addSphere(g, 0.1, maneMat, segs, [0, 0, 0.07], [1, 1, 0.45]);
    tagHitZone(g, 'ears');
    return g;
  };
  refs.earL = makeEar(-1);
  refs.earR = makeEar(1);
  head.add(refs.earL, refs.earR);

  root.add(head);
  refs.head = head;
}

function buildHoppy(root: THREE.Group, refs: BuddyRefs, segs: Segs): void {
  const c = buddyClayColors.hoppy;
  const green = makePlushMat(c.primary, { clearcoat: 0.48, clearcoatRoughness: 0.35, sheen: 0.25 });
  const bellyMat = makePlushMat(c.belly, { clearcoat: 0.38, sheen: 0.2 });
  const spotMat = makePlushMat(c.spot, { clearcoat: 0.4 });

  const body = new THREE.Mesh(createPearTorsoGeometry(segs, { widthScale: 1.06, depthScale: 1.0, height: 0.78, bellyBulge: 0.12 }), green);
  body.position.set(0, 0.16, 0);
  body.castShadow = true;
  root.add(body);
  refs.body = body;
  tagHitZone(body, 'belly');

  const belly = addSphere(root, 0.39, bellyMat, segs, [0, 0.48, 0.39], [0.96, 1.0, 0.62]);
  tagHitZone(belly, 'belly');

  // Cute subtle frog spots on back (visible from 180°!)
  addSphere(root, 0.1, spotMat, segs, [-0.18, 0.64, -0.34], [1, 0.9, 0.35]);
  addSphere(root, 0.13, spotMat, segs, [0.16, 0.5, -0.39], [1, 0.9, 0.35]);
  addSphere(root, 0.08, spotMat, segs, [-0.08, 0.38, -0.4], [1, 0.9, 0.35]);

  refs.throatPuff = addSphere(root, 0.24, bellyMat, segs, [0, 0.88, 0.34], [1.2, 0.88, 0.85]);

  refs.pawL = buildArticulatedArm(-1, [-0.42, 0.78, 0.08], green, green, segs, { length: 0.32, radius: 0.1, padColor: c.belly });
  refs.pawR = buildArticulatedArm(1, [0.42, 0.78, 0.08], green, green, segs, { length: 0.32, radius: 0.1, padColor: c.belly });

  const makeWebbedFoot = (side: -1 | 1) => {
    const g = new THREE.Group();
    g.position.set(side * 0.28, 0.2, 0.0);
    addCapsule(g, 0.14, 0.14, green, segs, [0, -0.06, -0.04], [0.25, 0, 0]);
    addSphere(g, 0.19, green, segs, [side * 0.04, -0.14, 0.16], [1.28, 0.38, 1.45]);
    addSphere(g, 0.068, green, segs, [side * 0.04 - 0.12, -0.14, 0.38]);
    addSphere(g, 0.068, green, segs, [side * 0.04, -0.14, 0.42]);
    addSphere(g, 0.068, green, segs, [side * 0.04 + 0.12, -0.14, 0.38]);
    tagHitZone(g, 'paws');
    return g;
  };
  refs.legL = makeWebbedFoot(-1);
  refs.legR = makeWebbedFoot(1);
  root.add(refs.pawL, refs.pawR, refs.legL, refs.legR);

  const head = new THREE.Group();
  head.position.set(0, 1.28, 0.02);
  const headMesh = new THREE.Mesh(createSculptedHeadGeometry(0.56, segs, { width: 1.22, height: 0.82, cheekPuff: 0.1 }), green);
  headMesh.castShadow = true;
  head.add(headMesh);

  // Raised eye bulges on top of head seated cleanly behind the soulful golden-iris frog eyes
  addSphere(head, 0.22, green, segs, [-0.32, 0.38, 0.16], [1.0, 1.0, 0.85]);
  addSphere(head, 0.22, green, segs, [0.32, 0.38, 0.16], [1.0, 1.0, 0.85]);
  const eyeL = buildSoulfulEye(head, -1, [-0.32, 0.39, 0.35], {
    radius: 0.16,
    irisColor: buddyClayColors.eyes.hoppy,
    lidColor: c.primary,
    browColor: c.smile,
    segs,
  });
  const eyeR = buildSoulfulEye(head, 1, [0.32, 0.39, 0.35], {
    radius: 0.16,
    irisColor: buddyClayColors.eyes.hoppy,
    lidColor: c.primary,
    browColor: c.smile,
    segs,
  });
  refs.eyeL = eyeL.eye;
  refs.eyeR = eyeR.eye;
  refs.eyelidL = eyeL.eyelid;
  refs.eyelidR = eyeR.eyelid;
  refs.browL = eyeL.brow;
  refs.browR = eyeR.brow;

  refs.jaw = buildOpenableMouth(head, [0, -0.06, 0.56], 0.2, segs);
  const cheeks = addCheekBlush(head, c.accent, 0.48, -0.02, 0.39, 0.105, 0.52, segs);
  refs.cheekL = cheeks.cheekL;
  refs.cheekR = cheeks.cheekR;
  tagHitZone(head, 'head');

  root.add(head);
  refs.head = head;
}

function buildGaju(root: THREE.Group, refs: BuddyRefs, segs: Segs): void {
  const c = buddyClayColors.gaju;
  const blue = makePlushMat(c.primary);
  const accent = makePlushMat(c.accent);
  const innerEar = makePlushMat(c.innerEar);
  const tuskMat = makeSmoothMat(c.tusk, { roughness: 0.25 });

  const body = new THREE.Mesh(createPearTorsoGeometry(segs, { widthScale: 1.15, depthScale: 1.06, bellyBulge: 0.1 }), blue);
  body.position.set(0, 0.16, 0);
  body.castShadow = true;
  root.add(body);
  refs.body = body;
  tagHitZone(body, 'belly');

  refs.pawL = buildArticulatedArm(-1, [-0.46, 0.82, 0.04], blue, blue, segs, { radius: 0.145, padColor: c.innerEar });
  refs.pawR = buildArticulatedArm(1, [0.46, 0.82, 0.04], blue, blue, segs, { radius: 0.145, padColor: c.innerEar });

  const makePillarLeg = (side: -1 | 1) => {
    const g = new THREE.Group();
    g.position.set(side * 0.26, 0.24, 0.0);
    addCapsule(g, 0.165, 0.18, blue, segs, [0, -0.08, 0]);
    addSphere(g, 0.18, blue, segs, [0, -0.17, 0.08], [1.15, 0.52, 1.25]);
    addSphere(g, 0.045, tuskMat, segs, [-0.085, -0.17, 0.25]);
    addSphere(g, 0.045, tuskMat, segs, [0, -0.17, 0.27]);
    addSphere(g, 0.045, tuskMat, segs, [0.085, -0.17, 0.25]);
    tagHitZone(g, 'paws');
    return g;
  };
  refs.legL = makePillarLeg(-1);
  refs.legR = makePillarLeg(1);
  root.add(refs.pawL, refs.pawR, refs.legL, refs.legR);

  const tail = new THREE.Group();
  tail.position.set(0, 0.38, -0.5);
  addTaperedCurveMesh(
    tail,
    [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -0.12, -0.14), new THREE.Vector3(0, -0.26, -0.2)],
    0.055,
    0.04,
    blue,
    segs,
  );
  addSphere(tail, 0.085, accent, segs, [0, -0.29, -0.2]);
  tagHitZone(tail, 'tail');
  root.add(tail);
  refs.tail = tail;

  const head = new THREE.Group();
  head.position.set(0, 1.44, 0.02);
  const headMesh = new THREE.Mesh(createSculptedHeadGeometry(0.6, segs, { width: 1.04, cheekPuff: 0.1 }), blue);
  headMesh.castShadow = true;
  head.add(headMesh);

  // Huge sculpted curved floppy elephant ears (look amazing from ALL 360° angles!)
  const makeFloppyEar = (side: -1 | 1) => {
    const g = new THREE.Group();
    g.position.set(side * 0.48, 0.08, -0.06);
    g.rotation.y = side * -0.22;
    g.rotation.z = side * -0.12;
    addSphere(g, 0.54, blue, segs, [side * 0.26, -0.02, 0], [0.95, 1.12, 0.16]);
    addSphere(g, 0.38, innerEar, segs, [side * 0.24, -0.02, 0.06], [0.9, 1.0, 0.12]);
    tagHitZone(g, 'ears');
    return g;
  };
  refs.earL = makeFloppyEar(-1);
  refs.earR = makeFloppyEar(1);
  head.add(refs.earL, refs.earR);

  // Continuous tapered S-curved elephant trunk with flared tip
  const trunk = new THREE.Group();
  trunk.position.set(0, -0.06, 0.52);
  addTaperedCurveMesh(
    trunk,
    [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, -0.16, 0.16),
      new THREE.Vector3(0, -0.34, 0.24),
      new THREE.Vector3(0, -0.46, 0.38),
      new THREE.Vector3(0, -0.36, 0.49),
    ],
    0.16,
    0.095,
    blue,
    segs,
  );
  addSphere(trunk, 0.1, accent, segs, [0, -0.34, 0.51], [1.15, 0.9, 0.9]);
  head.add(trunk);
  refs.trunk = trunk;

  // Curved ivory tusks
  addTaperedCurveMesh(
    head,
    [new THREE.Vector3(-0.2, -0.19, 0.48), new THREE.Vector3(-0.25, -0.28, 0.63), new THREE.Vector3(-0.22, -0.22, 0.72)],
    0.052,
    0.018,
    tuskMat,
    segs,
    10,
  );
  addTaperedCurveMesh(
    head,
    [new THREE.Vector3(0.2, -0.19, 0.48), new THREE.Vector3(0.25, -0.28, 0.63), new THREE.Vector3(0.22, -0.22, 0.72)],
    0.052,
    0.018,
    tuskMat,
    segs,
    10,
  );

  refs.jaw = buildOpenableMouth(head, [0, -0.27, 0.52], 0.1, segs, { withLipSmile: false });
  const eyeL = buildSoulfulEye(head, -1, [-0.26, 0.16, 0.49], {
    radius: 0.125,
    irisColor: buddyClayColors.eyes.gaju,
    lidColor: c.primary,
    browColor: c.accent,
    segs,
  });
  const eyeR = buildSoulfulEye(head, 1, [0.26, 0.16, 0.49], {
    radius: 0.125,
    irisColor: buddyClayColors.eyes.gaju,
    lidColor: c.primary,
    browColor: c.accent,
    segs,
  });
  refs.eyeL = eyeL.eye;
  refs.eyeR = eyeR.eye;
  refs.eyelidL = eyeL.eyelid;
  refs.eyelidR = eyeR.eyelid;
  refs.browL = eyeL.brow;
  refs.browR = eyeR.brow;
  const cheeks = addCheekBlush(head, c.blush, 0.43, -0.02, 0.44, 0.1, 0.48, segs);
  refs.cheekL = cheeks.cheekL;
  refs.cheekR = cheeks.cheekR;
  tagHitZone(head, 'head');

  root.add(head);
  refs.head = head;
}

function buildRexy(root: THREE.Group, refs: BuddyRefs, segs: Segs): void {
  const c = buddyClayColors.rexy;
  const teal = makePlushMat(c.primary, { clearcoat: 0.28, sheen: 0.35 });
  const coral = makeSmoothMat(c.accent, { roughness: 0.45 });
  const cream = makePlushMat(c.cream);
  const nostrilMat = makePlushMat(c.nostril);

  const body = new THREE.Mesh(createPearTorsoGeometry(segs, { widthScale: 1.02, depthScale: 1.12, bellyBulge: 0.12 }), teal);
  body.position.set(0, 0.16, 0);
  body.castShadow = true;
  root.add(body);
  refs.body = body;
  tagHitZone(body, 'belly');

  // Sculpted ribbed cream dino tummy plates
  const belly = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    addSphere(belly, 0.31 - Math.abs(i - 1.5) * 0.03, cream, segs, [0, 0.33 + i * 0.14, 0.3], [1.0, 0.42, 0.55]);
  }
  tagHitZone(belly, 'belly');
  root.add(belly);

  // Cute tiny articulated T-rex arms
  refs.pawL = buildArticulatedArm(-1, [-0.36, 0.78, 0.22], teal, cream, segs, { length: 0.25, radius: 0.095 });
  refs.pawR = buildArticulatedArm(1, [0.36, 0.78, 0.22], teal, cream, segs, { length: 0.25, radius: 0.095 });
  refs.legL = buildPlantedLeg(-1, 0.24, teal, cream, segs, { footWidth: 1.24, footLength: 1.48 });
  refs.legR = buildPlantedLeg(1, 0.24, teal, cream, segs, { footWidth: 1.24, footLength: 1.48 });
  root.add(refs.pawL, refs.pawR, refs.legL, refs.legR);

  // Thick sweeping S-curved dino tail + dorsal coral plates running all the way back!
  const tail = new THREE.Group();
  tail.position.set(0, 0.38, -0.36);
  addTaperedCurveMesh(
    tail,
    [
      new THREE.Vector3(0, 0.02, 0),
      new THREE.Vector3(0, -0.06, -0.34),
      new THREE.Vector3(0.1, -0.1, -0.66),
      new THREE.Vector3(0.18, 0.04, -0.84),
    ],
    0.24,
    0.075,
    teal,
    segs,
  );
  addRoundedCone(tail, 0.12, 0.26, coral, segs, [0, 0.2, -0.22], [-0.45, 0, 0], [1, 1, 0.62]);
  addRoundedCone(tail, 0.1, 0.22, coral, segs, [0.06, 0.11, -0.5], [-0.55, 0, 0], [1, 1, 0.62]);
  addRoundedCone(tail, 0.08, 0.18, coral, segs, [0.14, 0.08, -0.7], [-0.4, 0, 0], [1, 1, 0.62]);
  tagHitZone(tail, 'tail');
  root.add(tail);
  refs.tail = tail;

  // Spine coral plates on upper back bridging cleanly into the back-of-head plates
  addRoundedCone(root, 0.13, 0.28, coral, segs, [0, 1.12, -0.41], [-0.78, 0, 0], [1, 1, 0.62]);
  addRoundedCone(root, 0.145, 0.3, coral, segs, [0, 0.94, -0.32], [-0.35, 0, 0], [1, 1, 0.62]);
  addRoundedCone(root, 0.135, 0.28, coral, segs, [0, 0.72, -0.45], [-0.55, 0, 0], [1, 1, 0.62]);

  const head = new THREE.Group();
  head.position.set(0, 1.4, 0.06);
  const headMesh = new THREE.Mesh(createSculptedHeadGeometry(0.56, segs, { width: 1.06, depth: 1.12, cheekPuff: 0.1 }), teal);
  headMesh.castShadow = true;
  head.add(headMesh);
  refs.snout = addSphere(head, 0.3, teal, segs, [0, -0.1, 0.46], [1.06, 0.82, 1.04]);
  addSphere(head, 0.042, nostrilMat, segs, [-0.09, -0.02, 0.74]);
  addSphere(head, 0.042, nostrilMat, segs, [0.09, -0.02, 0.74]);
  refs.jaw = buildOpenableMouth(head, [0, -0.2, 0.74], 0.15, segs, { withTeeth: true });

  // Head coral plates following the back-of-skull ellipsoid contour
  addRoundedCone(head, 0.145, 0.3, coral, segs, [0, 0.56, -0.04], [-0.1, 0, 0], [1, 1, 0.62]);
  addRoundedCone(head, 0.14, 0.3, coral, segs, [0, 0.46, -0.39], [-0.62, 0, 0], [1, 1, 0.62]);
  addRoundedCone(head, 0.135, 0.28, coral, segs, [0, 0.18, -0.62], [-1.12, 0, 0], [1, 1, 0.62]);
  addRoundedCone(head, 0.125, 0.26, coral, segs, [0, -0.12, -0.61], [-1.55, 0, 0], [1, 1, 0.62]);

  const eyeL = buildSoulfulEye(head, -1, [-0.26, 0.14, 0.48], {
    radius: 0.13,
    irisColor: buddyClayColors.eyes.rexy,
    lidColor: c.primary,
    browColor: c.nostril,
    segs,
  });
  const eyeR = buildSoulfulEye(head, 1, [0.26, 0.14, 0.48], {
    radius: 0.13,
    irisColor: buddyClayColors.eyes.rexy,
    lidColor: c.primary,
    browColor: c.nostril,
    segs,
  });
  refs.eyeL = eyeL.eye;
  refs.eyeR = eyeR.eye;
  refs.eyelidL = eyeL.eyelid;
  refs.eyelidR = eyeR.eyelid;
  refs.browL = eyeL.brow;
  refs.browR = eyeR.brow;
  const cheeks = addCheekBlush(head, c.blush, 0.4, -0.04, 0.44, 0.095, 0.52, segs);
  refs.cheekL = cheeks.cheekL;
  refs.cheekR = cheeks.cheekR;
  tagHitZone(head, 'head');

  root.add(head);
  refs.head = head;
}

function buildCoco(root: THREE.Group, refs: BuddyRefs, segs: Segs): void {
  const c = buddyClayColors.coco;
  const peach = makePlushMat(c.primary);
  const cream = makePlushMat(c.cream);
  const pink = makePlushMat(c.rosyPink);
  const bowMat = makeSmoothMat(c.accent, { roughness: 0.35 });
  const noseMat = makeGlossyMat(c.nose);

  const body = new THREE.Mesh(createPearTorsoGeometry(segs, { widthScale: 0.98, depthScale: 0.98 }), peach);
  body.position.set(0, 0.16, 0);
  body.castShadow = true;
  root.add(body);
  refs.body = body;
  tagHitZone(body, 'belly');

  const belly = addSphere(root, 0.36, cream, segs, [0, 0.52, 0.36], [0.96, 1.08, 0.62]);
  tagHitZone(belly, 'belly');

  // Satin peach ribbon neck bow
  const bow = new THREE.Group();
  bow.position.set(0, 0.96, 0.32);
  addRoundedCone(bow, 0.11, 0.22, bowMat, segs, [-0.15, 0, 0], [0, 0, -Math.PI / 2]);
  addRoundedCone(bow, 0.11, 0.22, bowMat, segs, [0.15, 0, 0], [0, 0, Math.PI / 2]);
  addSphere(bow, 0.068, bowMat, segs, [0, 0, 0.02]);
  root.add(bow);
  refs.bowTie = bow;

  refs.pawL = buildArticulatedArm(-1, [-0.36, 0.84, 0.04], peach, cream, segs);
  refs.pawR = buildArticulatedArm(1, [0.36, 0.84, 0.04], peach, cream, segs);
  refs.legL = buildPlantedLeg(-1, 0.22, peach, cream, segs, { footWidth: 1.15, footLength: 1.72 });
  refs.legR = buildPlantedLeg(1, 0.22, peach, cream, segs, { footWidth: 1.15, footLength: 1.72 });
  root.add(refs.pawL, refs.pawR, refs.legL, refs.legR);

  // Big fluffy multi-puff cotton tail on the back
  const tail = new THREE.Group();
  tail.position.set(0, 0.36, -0.44);
  addSphere(tail, 0.18, cream, segs, [0, 0, -0.05]);
  addSphere(tail, 0.11, cream, segs, [-0.08, 0.09, -0.07]);
  addSphere(tail, 0.11, cream, segs, [0.08, 0.09, -0.07]);
  addSphere(tail, 0.1, cream, segs, [0, -0.09, -0.09]);
  tagHitZone(tail, 'tail');
  root.add(tail);
  refs.tail = tail;

  const head = new THREE.Group();
  head.position.set(0, 1.44, 0.02);
  const headMesh = new THREE.Mesh(createSculptedHeadGeometry(0.57, segs, { width: 1.06, cheekPuff: 0.14 }), peach);
  headMesh.castShadow = true;
  head.add(headMesh);
  refs.snout = addSphere(head, 0.22, cream, segs, [0, -0.13, 0.48], [1.15, 0.84, 0.94]);
  addSphere(head, 0.065, noseMat, segs, [0, -0.08, 0.69], [1.2, 0.88, 0.82]);
  refs.jaw = buildOpenableMouth(head, [0, -0.21, 0.66], 0.11, segs, { withTeeth: true });

  const eyeL = buildSoulfulEye(head, -1, [-0.23, 0.11, 0.47], {
    radius: 0.135,
    irisColor: buddyClayColors.eyes.coco,
    lidColor: c.primary,
    browColor: c.accent,
    segs,
  });
  const eyeR = buildSoulfulEye(head, 1, [0.23, 0.11, 0.47], {
    radius: 0.135,
    irisColor: buddyClayColors.eyes.coco,
    lidColor: c.primary,
    browColor: c.accent,
    segs,
  });
  refs.eyeL = eyeL.eye;
  refs.eyeR = eyeR.eye;
  refs.eyelidL = eyeL.eyelid;
  refs.eyelidR = eyeR.eyelid;
  refs.browL = eyeL.brow;
  refs.browR = eyeR.brow;
  const cheeks = addCheekBlush(head, c.rosyPink, 0.42, -0.06, 0.41, 0.135, 0.72, segs);
  refs.cheekL = cheeks.cheekL;
  refs.cheekR = cheeks.cheekR;
  tagHitZone(head, 'head');

  // Long sculpted plush lop ears draping gracefully outward & down
  const makeEar = (side: -1 | 1) => {
    const g = new THREE.Group();
    g.position.set(side * 0.34, 0.46, -0.04);
    addTaperedCurveMesh(
      g,
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(side * 0.14, 0.02, -0.02),
        new THREE.Vector3(side * 0.24, -0.34, 0.02),
        new THREE.Vector3(side * 0.22, -0.68, 0.08),
      ],
      0.13,
      0.16,
      peach,
      segs,
    );
    addCapsule(g, 0.07, 0.38, pink, segs, [side * 0.13, -0.42, 0.05], [-0.14, 0, side * -0.04], [0.35, 1, 0.65]);
    tagHitZone(g, 'ears');
    return g;
  };
  refs.earL = makeEar(-1);
  refs.earR = makeEar(1);
  head.add(refs.earL, refs.earR);

  root.add(head);
  refs.head = head;
}

function buildOllie(root: THREE.Group, refs: BuddyRefs, segs: Segs): void {
  const c = buddyClayColors.ollie;
  const purple = makePlushMat(c.primary);
  const darkPurple = makePlushMat(c.wingTip);
  const cream = makePlushMat(c.cream);
  const beakMat = makeSmoothMat(c.beak);
  const glassesMat = makeSmoothMat(c.accent, {
    emissive: c.accent,
    emissiveIntensity: 0.25,
    metalness: 0.62,
    roughness: 0.2,
  });

  const body = new THREE.Mesh(createPearTorsoGeometry(segs, { widthScale: 1.06, depthScale: 1.02 }), purple);
  body.position.set(0, 0.19, 0);
  body.castShadow = true;
  root.add(body);
  refs.body = body;
  tagHitZone(body, 'belly');

  const belly = addSphere(root, 0.39, cream, segs, [0, 0.55, 0.37], [0.94, 1.04, 0.62]);
  // Sculpted scalloped feather scales on chest & back (looks gorgeous in 360°!)
  for (let row = 0; row < 2; row++) {
    for (let col = -1; col <= 1; col++) {
      addSphere(root, 0.085, darkPurple, segs, [col * 0.15, 0.65 - row * 0.15, -0.4], [1.1, 0.85, 0.35]);
    }
  }
  tagHitZone(belly, 'belly');

  // Sculpted orange owl talons planted clearly on top of pedestal
  const makeTalons = (side: -1 | 1) => {
    const g = new THREE.Group();
    g.position.set(side * 0.21, 0.09, 0.19);
    addCapsule(g, 0.055, 0.18, beakMat, segs, [-0.07, -0.02, 0.06], [Math.PI / 2, 0, 0.25]);
    addCapsule(g, 0.055, 0.2, beakMat, segs, [0, -0.02, 0.08], [Math.PI / 2, 0, 0]);
    addCapsule(g, 0.055, 0.18, beakMat, segs, [0.07, -0.02, 0.06], [Math.PI / 2, 0, -0.25]);
    tagHitZone(g, 'paws');
    return g;
  };
  refs.legL = makeTalons(-1);
  refs.legR = makeTalons(1);
  root.add(refs.legL, refs.legR);

  // Articulated feathered wings
  const makeWing = (side: -1 | 1) => {
    const g = new THREE.Group();
    g.position.set(side * 0.44, 0.82, 0.0);
    g.rotation.z = side * 0.22;
    addSphere(g, 0.3, purple, segs, [side * 0.06, -0.22, 0], [0.44, 1.12, 0.85]);
    addSphere(g, 0.16, darkPurple, segs, [side * 0.08, -0.44, 0.04], [0.55, 0.9, 0.8]);
    tagHitZone(g, 'paws');
    return g;
  };
  refs.wingL = makeWing(-1);
  refs.wingR = makeWing(1);
  refs.pawL = refs.wingL;
  refs.pawR = refs.wingR;
  root.add(refs.wingL, refs.wingR);

  // 5-feather fanned tail on back
  const tail = new THREE.Group();
  tail.position.set(0, 0.3, -0.42);
  for (let i = -2; i <= 2; i++) {
    addCapsule(tail, 0.075, 0.22, darkPurple, segs, [i * 0.095, -Math.abs(i) * 0.02, -0.06], [0.7, 0, i * -0.22], [1, 1, 0.45]);
  }
  tagHitZone(tail, 'tail');
  root.add(tail);
  refs.tail = tail;

  const head = new THREE.Group();
  head.position.set(0, 1.44, 0.02);
  const headMesh = new THREE.Mesh(createSculptedHeadGeometry(0.57, segs, { width: 1.06, cheekPuff: 0.08 }), purple);
  headMesh.castShadow = true;
  head.add(headMesh);
  addSphere(head, 0.46, cream, segs, [0, 0.04, 0.42], [1.0, 0.96, 0.26]);

  const eyeL = buildSoulfulEye(head, -1, [-0.22, 0.12, 0.53], {
    radius: 0.138,
    irisColor: buddyClayColors.eyes.ollie,
    lidColor: c.primary,
    browColor: c.wingTip,
    segs,
  });
  const eyeR = buildSoulfulEye(head, 1, [0.22, 0.12, 0.53], {
    radius: 0.138,
    irisColor: buddyClayColors.eyes.ollie,
    lidColor: c.primary,
    browColor: c.wingTip,
    segs,
  });
  refs.eyeL = eyeL.eye;
  refs.eyeR = eyeR.eye;
  refs.eyelidL = eyeL.eyelid;
  refs.eyelidR = eyeR.eyelid;
  refs.browL = eyeL.brow;
  refs.browR = eyeR.brow;

  // Metallic golden explorer glasses with wrap-around temples seated snug against face disc
  const glasses = new THREE.Group();
  glasses.position.set(0, 0.12, 0.54);
  const lensL = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.028, 12, segs.w), glassesMat);
  lensL.position.x = -0.22;
  const lensR = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.028, 12, segs.w), glassesMat);
  lensR.position.x = 0.22;
  glasses.add(lensL, lensR);
  addCapsule(glasses, 0.02, 0.08, glassesMat, segs, [0, 0, 0], [0, 0, Math.PI / 2]);
  addCapsule(glasses, 0.02, 0.55, glassesMat, segs, [-0.42, 0, -0.28], [Math.PI / 2, 0, 0]);
  addCapsule(glasses, 0.02, 0.55, glassesMat, segs, [0.42, 0, -0.28], [Math.PI / 2, 0, 0]);
  const glassesLight = new THREE.PointLight(c.accent, 0.0, 2.5);
  glassesLight.position.set(0, 0, 0.35);
  glasses.add(glassesLight);
  head.add(glasses);
  refs.glasses = glasses;
  refs.glassesLight = glassesLight;

  // Openable orange owl beak
  addRoundedCone(head, 0.095, 0.22, beakMat, segs, [0, -0.05, 0.62], [Math.PI / 2 + 0.08, 0, 0]);
  const lowerBeak = new THREE.Group();
  lowerBeak.position.set(0, -0.1, 0.59);
  addRoundedCone(lowerBeak, 0.075, 0.16, beakMat, segs, [0, -0.02, 0.02], [Math.PI / 2 + 0.3, 0, 0]);
  head.add(lowerBeak);
  refs.jaw = lowerBeak;
  refs.mouthType = 'beak';

  const cheeks = addCheekBlush(head, c.blush, 0.37, -0.05, 0.48, 0.085, 0.48, segs);
  refs.cheekL = cheeks.cheekL;
  refs.cheekR = cheeks.cheekR;
  tagHitZone(head, 'head');

  const makeTuft = (side: -1 | 1) => {
    const g = new THREE.Group();
    g.position.set(side * 0.34, 0.54, -0.02);
    g.rotation.z = side * -0.28;
    addRoundedCone(g, 0.145, 0.34, purple, segs, [0, 0.12, 0], [0, 0, 0], [1, 1, 0.72]);
    tagHitZone(g, 'ears');
    return g;
  };
  refs.earL = makeTuft(-1);
  refs.earR = makeTuft(1);
  head.add(refs.earL, refs.earR);

  root.add(head);
  refs.head = head;
}

function buildPip(root: THREE.Group, refs: BuddyRefs, segs: Segs): void {
  const c = buddyClayColors.pip;
  const navy = makePlushMat(c.primary, { clearcoat: 0.42, clearcoatRoughness: 0.38, sheen: 0.3 });
  const white = makePlushMat(c.belly, { clearcoat: 0.25, sheen: 0.45 });
  const bowMat = makeSmoothMat(c.accent, { roughness: 0.3 });
  const orange = makeSmoothMat(c.beakFeet, { roughness: 0.35 });

  const body = new THREE.Mesh(createPearTorsoGeometry(segs, { widthScale: 1.04, depthScale: 1.0, height: 0.88, bellyBulge: 0.1 }), navy);
  body.position.set(0, 0.19, 0);
  body.castShadow = true;
  root.add(body);
  refs.body = body;
  tagHitZone(body, 'belly');

  const belly = addSphere(root, 0.41, white, segs, [0, 0.56, 0.38], [0.94, 1.06, 0.62]);
  tagHitZone(belly, 'belly');

  // Sunshine-yellow explorer bow tie
  const bowTie = new THREE.Group();
  bowTie.position.set(0, 0.96, 0.34);
  addRoundedCone(bowTie, 0.12, 0.23, bowMat, segs, [-0.16, 0, 0], [0, 0, -Math.PI / 2]);
  addRoundedCone(bowTie, 0.12, 0.23, bowMat, segs, [0.16, 0, 0], [0, 0, Math.PI / 2]);
  addSphere(bowTie, 0.072, bowMat, segs, [0, 0, 0.02]);
  root.add(bowTie);
  refs.bowTie = bowTie;

  // Curved penguin flippers held expressively at sides
  const makeFlipper = (side: -1 | 1) => {
    const g = new THREE.Group();
    g.position.set(side * 0.44, 0.84, 0.0);
    g.rotation.z = side * 0.26;
    addTaperedCurveMesh(
      g,
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(side * 0.12, -0.26, 0.04),
        new THREE.Vector3(side * 0.16, -0.5, 0.08),
      ],
      0.11,
      0.065,
      navy,
      segs,
    );
    g.scale.set(0.65, 1, 1.15);
    tagHitZone(g, 'paws');
    return g;
  };
  refs.flipperL = makeFlipper(-1);
  refs.flipperR = makeFlipper(1);
  refs.pawL = refs.flipperL;
  refs.pawR = refs.flipperR;
  root.add(refs.flipperL, refs.flipperR);

  // Big bright orange webbed feet resting cleanly at y = 0
  const makeFoot = (side: -1 | 1) => {
    const g = new THREE.Group();
    g.position.set(side * 0.25, 0.08, 0.2);
    addSphere(g, 0.2, orange, segs, [0, 0, 0], [1.35, 0.38, 1.38]);
    addSphere(g, 0.06, orange, segs, [-0.12, 0, 0.24]);
    addSphere(g, 0.06, orange, segs, [0, 0, 0.27]);
    addSphere(g, 0.06, orange, segs, [0.12, 0, 0.24]);
    tagHitZone(g, 'paws');
    return g;
  };
  refs.legL = makeFoot(-1);
  refs.legR = makeFoot(1);
  root.add(refs.legL, refs.legR);

  // Angled navy penguin tail wedge visible from side & back
  const tail = new THREE.Group();
  tail.position.set(0, 0.26, -0.4);
  addRoundedCone(tail, 0.16, 0.32, navy, segs, [0, -0.02, -0.1], [-1.05, 0, 0], [1.2, 1, 0.55]);
  tagHitZone(tail, 'tail');
  root.add(tail);
  refs.tail = tail;

  const head = new THREE.Group();
  head.position.set(0, 1.44, 0.02);
  const headMesh = new THREE.Mesh(createSculptedHeadGeometry(0.55, segs, { width: 1.04, cheekPuff: 0.08 }), navy);
  headMesh.castShadow = true;
  head.add(headMesh);
  // Heart-shaped white face mask positioned cleanly behind eyes
  addSphere(head, 0.34, white, segs, [-0.15, 0.07, 0.41], [1.0, 1.05, 0.28]);
  addSphere(head, 0.34, white, segs, [0.15, 0.07, 0.41], [1.0, 1.05, 0.28]);
  addSphere(head, 0.33, white, segs, [0, -0.07, 0.41], [1.14, 0.92, 0.28]);

  const eyeL = buildSoulfulEye(head, -1, [-0.2, 0.13, 0.52], {
    radius: 0.122,
    irisColor: buddyClayColors.eyes.pip,
    lidColor: c.primary,
    browColor: c.primary,
    segs,
  });
  const eyeR = buildSoulfulEye(head, 1, [0.2, 0.13, 0.52], {
    radius: 0.122,
    irisColor: buddyClayColors.eyes.pip,
    lidColor: c.primary,
    browColor: c.primary,
    segs,
  });
  refs.eyeL = eyeL.eye;
  refs.eyeR = eyeR.eye;
  refs.eyelidL = eyeL.eyelid;
  refs.eyelidR = eyeR.eyelid;
  refs.browL = eyeL.brow;
  refs.browR = eyeR.brow;

  // Openable orange penguin beak
  addRoundedCone(head, 0.105, 0.24, orange, segs, [0, -0.06, 0.62], [Math.PI / 2, 0, 0], [1.22, 1, 0.6]);
  const lowerBeak = new THREE.Group();
  lowerBeak.position.set(0, -0.11, 0.59);
  addRoundedCone(lowerBeak, 0.082, 0.18, orange, segs, [0, -0.01, 0.02], [Math.PI / 2 + 0.28, 0, 0], [1.15, 1, 0.5]);
  head.add(lowerBeak);
  refs.jaw = lowerBeak;
  refs.mouthType = 'beak';

  const cheeks = addCheekBlush(head, c.blush, 0.36, -0.04, 0.45, 0.09, 0.52, segs);
  refs.cheekL = cheeks.cheekL;
  refs.cheekR = cheeks.cheekR;
  tagHitZone(head, 'head');

  root.add(head);
  refs.head = head;
}

function disposeObjectTree(root: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry && typeof mesh.geometry.dispose === 'function') {
      geometries.add(mesh.geometry);
    }
    const mat = mesh.material;
    if (Array.isArray(mat)) {
      mat.forEach((m) => materials.add(m));
    } else if (mat) {
      materials.add(mat);
    }
  });

  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => m.dispose());
}

/**
 * Builds the sculpted Talking-Tom-style procedural 3D buddy with organic
 * pear torso, puffed cheeks, soulful layered eyes + blinking lids + brows,
 * openable 3D mouth, articulated arms/legs, 360° back details, hit-zone tags,
 * live 3D wardrobe attachments, floating 3D hearts, and warm turntable pedestal.
 */
export function buildProceduralMesh(
  characterId: CharacterId,
  options?: ProceduralBuildOptions,
): ProceduralBuddyBuild {
  const config = getCharacterConfig(characterId);
  const segs = getSegments(Boolean(options?.lowPoly));
  const root = new THREE.Group();
  root.name = `buddy_${characterId}`;
  root.scale.setScalar(config.scale);

  const refs = createEmptyRefs(root);

  switch (characterId) {
    case 'jiggy':
      buildJiggy(root, refs, segs);
      break;
    case 'barnaby':
      buildBarnaby(root, refs, segs);
      break;
    case 'mochi':
      buildMochi(root, refs, segs);
      break;
    case 'surya':
      buildSurya(root, refs, segs);
      break;
    case 'hoppy':
      buildHoppy(root, refs, segs);
      break;
    case 'gaju':
      buildGaju(root, refs, segs);
      break;
    case 'rexy':
      buildRexy(root, refs, segs);
      break;
    case 'coco':
      buildCoco(root, refs, segs);
      break;
    case 'ollie':
      buildOllie(root, refs, segs);
      break;
    case 'pip':
      buildPip(root, refs, segs);
      break;
  }

  refs.wardrobeGroup = buildWardrobeAccessories(root, refs.head, characterId, options?.equipped, segs);

  const extras = buildStageExtras(root, segs, options?.auraColor);
  refs.confettiGroup = extras.confettiGroup;
  refs.heartsGroup = extras.heartsGroup;
  refs.zzzGroup = extras.zzzGroup;
  refs.auraPedestal = extras.auraPedestal;

  return {
    group: root,
    refs,
    dispose: () => disposeObjectTree(root),
  };
}
