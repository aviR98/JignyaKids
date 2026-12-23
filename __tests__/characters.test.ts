import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';

import { buildProceduralMesh } from '@/characters/buildProceduralMesh';
import {
  CHARACTER_CONFIGS,
  CHARACTER_LIST,
  type CoreAnimState,
  type CharacterId,
} from '@/characters/characterConfig';
import { resolveRealPhoto } from '@/components/RealFriendReveal';

const ROOT = process.cwd();
const REQUIRED_ANIMS: readonly CoreAnimState[] = [
  'idle',
  'tap_react',
  'hint',
  'victory',
  'sleepy_calm',
];

const EXPECTED_IDS: readonly CharacterId[] = [
  'jiggy',
  'barnaby',
  'mochi',
  'surya',
  'hoppy',
  'gaju',
  'rexy',
  'coco',
  'ollie',
  'pip',
];

function walkSourceFiles(dir: string, acc: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkSourceFiles(full, acc);
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      acc.push(full);
    }
  }
  return acc;
}

describe('JignyaKids 3D Character & Compassion System', () => {
  test('all 10 characters exist with all 5 required animations and >= 5 animal facts', () => {
    expect(CHARACTER_LIST).toHaveLength(10);

    for (const id of EXPECTED_IDS) {
      const cfg = CHARACTER_CONFIGS[id];
      expect(cfg).toBeDefined();
      expect(cfg.id).toBe(id);
      for (const anim of REQUIRED_ANIMS) {
        expect(cfg.animations[anim]).toBeDefined();
        expect(cfg.animations[anim].clip.length).toBeGreaterThan(0);
      }
      expect(cfg.pedagogy.animalFacts.length).toBeGreaterThanOrEqual(5);
      expect(cfg.pedagogy.compassionLessons.length).toBeGreaterThanOrEqual(1);
      expect(cfg.fallbackSticker).toBeDefined();
      expect(cfg.voice.greetingShort.trim().length).toBeGreaterThan(0);
      expect(cfg.voice.greetingShort.trim().split(/\s+/).length).toBeLessThanOrEqual(6);
    }
  });

  test('no fallbackLottie references remain in src/ or scripts/', () => {
    const legacyToken = ['fallback', 'Lottie'].join('');
    const srcFiles = walkSourceFiles(path.join(ROOT, 'src'));
    const scriptFiles = fs
      .readdirSync(path.join(ROOT, 'scripts'), { withFileTypes: true })
      .filter((e) => !e.isDirectory() && /\.(js|mjs|cjs|ts|tsx)$/.test(e.name))
      .map((e) => path.join(ROOT, 'scripts', e.name));
    const offenders: string[] = [];
    for (const file of [...srcFiles, ...scriptFiles]) {
      const content = fs.readFileSync(file, 'utf8');
      if (content.includes(legacyToken)) {
        offenders.push(path.relative(ROOT, file));
      }
    }
    expect(offenders).toEqual([]);
  });

  test('character copy contains zero loot-box, pay-to-win, or animal-harm wording', () => {
    const forbiddenLoot = /\b(loot\s*box|gacha|pay[- ]to[- ]win|mystery\s*crate|paid\s*unlock)\b/i;
    const forbiddenHarm = /\b(catch|trap|hunt|cage|caged|hurt|scared|kill)\b/i;

    const textBuckets: string[] = [];
    for (const cfg of CHARACTER_LIST) {
      textBuckets.push(
        cfg.name,
        cfg.species,
        cfg.role,
        cfg.voice.greeting,
        cfg.voice.greetingShort,
        cfg.voice.careThankYou,
        ...cfg.voice.encouragement,
        cfg.pedagogy.realFriendTitle,
        cfg.pedagogy.realFriendCaption,
        ...cfg.pedagogy.animalFacts,
      );
      for (const quest of cfg.pedagogy.compassionLessons) {
        textBuckets.push(
          quest.prompt,
          quest.optionA.label,
          quest.optionA.praise,
          quest.optionA.explanation,
          quest.optionB.label,
          quest.optionB.praise,
          quest.optionB.explanation,
        );
      }
    }

    const combined = textBuckets.join(' | ');
    expect(combined).not.toMatch(forbiddenLoot);
    expect(combined).not.toMatch(forbiddenHarm);

    const wardrobeSource = fs.readFileSync(
      path.join(ROOT, 'src/constants/wardrobe.ts'),
      'utf8',
    );
    expect(wardrobeSource).not.toMatch(/\b(gacha|pay[- ]to[- ]win|mystery\s*crate)\b/i);
  });

  test('BuddyCanvas import is strictly restricted to pet-room.tsx and character-showcase.tsx', () => {
    const toPosix = (p: string) => p.replace(/\\/g, '/');
    const allowed = new Set([
      'src/app/(tabs)/pet-room.tsx',
      'src/app/(dev)/character-showcase.tsx',
    ]);

    const files = walkSourceFiles(path.join(ROOT, 'src'));
    const offenders: string[] = [];

    for (const file of files) {
      const rel = toPosix(path.relative(ROOT, file));
      if (rel === 'src/components/BuddyCanvas.tsx') continue;
      const content = fs.readFileSync(file, 'utf8');
      if (/from\s+['"]@\/components\/BuddyCanvas['"]|from\s+['"]\.\/BuddyCanvas['"]/.test(content)) {
        if (!allowed.has(rel)) {
          offenders.push(rel);
        }
      }
    }

    expect(offenders).toEqual([]);
  });

  test('buildProceduralMesh builds all 10 claymorphic characters with signature refs and disposes cleanly', () => {
    const signatureRefByCharacter: Record<CharacterId, keyof ReturnType<typeof buildProceduralMesh>['refs']> = {
      jiggy: 'sparkTuft',
      barnaby: 'body',
      mochi: 'scarfTipL',
      surya: 'mane',
      hoppy: 'throatPuff',
      gaju: 'trunk',
      rexy: 'tail',
      coco: 'earL',
      ollie: 'glasses',
      pip: 'bowTie',
    };

    for (const id of EXPECTED_IDS) {
      const built = buildProceduralMesh(id, {
        lowPoly: true,
        equipped: { hat: 'wonder-crown', outfit: 'star-cape', aura: 'none', theme: 'meadow' },
      });
      expect(built.group).toBeInstanceOf(THREE.Group);
      expect(built.group.children.length).toBeGreaterThan(0);

      let hasPhysicalMat = false;
      const seenZones = new Set<string>();
      built.group.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.material instanceof THREE.MeshPhysicalMaterial) {
          hasPhysicalMat = true;
        }
        if (typeof obj.userData?.hitZone === 'string') {
          seenZones.add(obj.userData.hitZone);
        }
      });
      expect(hasPhysicalMat).toBe(true);
      expect(seenZones.has('head')).toBe(true);
      expect(seenZones.has('belly')).toBe(true);
      expect(seenZones.has('paws')).toBe(true);

      const sigKey = signatureRefByCharacter[id];
      expect(built.refs[sigKey]).not.toBeNull();
      expect(built.refs.head).not.toBeNull();
      expect(built.refs.eyelidL).not.toBeNull();
      expect(built.refs.eyelidR).not.toBeNull();
      expect(built.refs.jaw).not.toBeNull();
      expect(built.refs.pawL).not.toBeNull();
      expect(built.refs.pawR).not.toBeNull();
      expect(built.refs.legL).not.toBeNull();
      expect(built.refs.legR).not.toBeNull();
      expect(built.refs.wardrobeGroup).not.toBeNull();
      expect(built.refs.zzzGroup).not.toBeNull();
      const expectedMouthType = id === 'ollie' || id === 'pip' ? 'beak' : 'mouth';
      expect(built.refs.mouthType).toBe(expectedMouthType);

      expect(() => built.dispose()).not.toThrow();

      const helmetBuilt = buildProceduralMesh(id, {
        lowPoly: true,
        equipped: { hat: 'space-helmet', outfit: 'none', aura: 'none', theme: 'meadow' },
      });
      expect(helmetBuilt.refs.wardrobeGroup).not.toBeNull();
      expect(() => helmetBuilt.dispose()).not.toThrow();
    }

    const meshSource = fs.readFileSync(
      path.join(ROOT, 'src/characters/buildProceduralMesh.ts'),
      'utf8',
    );
    expect(meshSource).toContain('const HAT_OFFSET: Record<CharacterId, number>');
    for (const id of EXPECTED_IDS) {
      expect(meshSource).toMatch(new RegExp(`\\b${id}:\\s*\\d+\\.\\d+`));
    }
  });

  test('resolveRealPhoto resolves bundled offline wildlife photos for all 10 characters', () => {
    for (const id of EXPECTED_IDS) {
      const photo = resolveRealPhoto(id);
      expect(photo).not.toBeNull();
    }
  });
});
