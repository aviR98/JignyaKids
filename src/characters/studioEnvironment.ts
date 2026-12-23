import * as THREE from 'three';

import { RoomEnvironment } from '@/three/RoomEnvironment';

let cachedPlushBump: THREE.DataTexture | null = null;
let cachedContactShadow: THREE.DataTexture | null = null;

/**
 * Generates an offline studio IBL reflection map via Three.js RoomEnvironment
 * + PMREMGenerator and enables ACES Filmic tone mapping so plush/clay buddies
 * have warm specular highlights, rim lighting, and rich depth with zero network calls.
 */
export function applyStudioEnvironment(
  gl: THREE.WebGLRenderer,
  scene: THREE.Scene,
): () => void {
  let pmrem: THREE.PMREMGenerator | null = null;
  let roomEnv: RoomEnvironment | null = null;
  let envRT: THREE.WebGLRenderTarget | null = null;
  const prevEnvironment = scene.environment;
  const prevIntensity = scene.environmentIntensity;

  try {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 0.88;

    pmrem = new THREE.PMREMGenerator(gl);
    // compileEquirectangularShader() is deprecated/no-op on modern three; keep for older revisions.
    if (parseInt(THREE.REVISION, 10) < 160) pmrem.compileEquirectangularShader();
    roomEnv = new RoomEnvironment();
    envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.36;
  } catch {
    // Gracefully fall back to direct studio lighting on minimal GL contexts / Jest.
  }

  return () => {
    try {
      if (scene.environment && envRT && scene.environment === envRT.texture) {
        scene.environment = prevEnvironment;
        scene.environmentIntensity = prevIntensity;
      }
      envRT?.dispose();
      roomEnv?.disposeResources();
      pmrem?.dispose();
    } catch {
      // Ignore cleanup errors on already-destroyed contexts.
    }
  };
}

/**
 * Cached 64×64 tileable subtle soft-plush micro-grain bump texture so fur/clay
 * materials catch studio light with tactile velvet softness instead of flat plastic.
 */
export function getPlushBumpTexture(): THREE.DataTexture {
  if (cachedPlushBump) return cachedPlushBump;

  const size = 64;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Deterministic smooth micro-weave noise (tileable across edges)
      const u = (x / size) * Math.PI * 2;
      const v = (y / size) * Math.PI * 2;
      const wave =
        Math.sin(u * 5 + v * 3) * 0.25 +
        Math.cos(u * 11 - v * 7) * 0.2 +
        Math.sin(u * 17 + v * 13) * 0.15;
      const val = Math.max(0, Math.min(255, Math.round(128 + wave * 64)));
      const idx = (y * size + x) * 4;
      data[idx] = val;
      data[idx + 1] = val;
      data[idx + 2] = val;
      data[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.needsUpdate = true;
  cachedPlushBump = tex;
  return tex;
}

/**
 * Cached 64×64 radial alpha falloff texture for realistic soft ambient-occlusion
 * contact shadows right under the character's feet.
 */
export function getContactShadowTexture(): THREE.DataTexture {
  if (cachedContactShadow) return cachedContactShadow;

  const size = 64;
  const data = new Uint8Array(size * size * 4);
  const half = (size - 1) / 2;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x - half) / half;
      const dy = (y - half) / half;
      const d = Math.sqrt(dx * dx + dy * dy);
      const alpha = Math.max(0, 1 - d);
      const smooth = alpha * alpha * (3 - 2 * alpha);
      const idx = (y * size + x) * 4;
      data[idx] = 45;
      data[idx + 1] = 32;
      data[idx + 2] = 55;
      data[idx + 3] = Math.round(smooth * 175);
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.needsUpdate = true;
  cachedContactShadow = tex;
  return tex;
}
