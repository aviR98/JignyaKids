#!/usr/bin/env node
/**
 * JignyaKids asset validator for CI and local checks:
 * 1. Verifies all 10 real-world animal photos exist under assets/images/real-animals/{id}.jpg,
 *    are valid JPEGs (FF D8 FF magic), are exactly 800×800 pixels, and <= 150 KB.
 * 2. Scans assets/ recursively for any .glb files and asserts:
 *    - file size <= 5 MB
 *    - valid glTF 2.0 binary header ("glTF")
 *    - total triangle count across mesh primitives <= 30,000
 */
const fs = require('node:fs');
const path = require('node:path');

const ROOT = process.cwd();
const REAL_ANIMALS_DIR = path.join(ROOT, 'assets', 'images', 'real-animals');
const CHARACTER_IDS = [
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

const MAX_PHOTO_BYTES = 150 * 1024;
const REQUIRED_PHOTO_DIM = 800;
const MAX_GLB_BYTES = 5 * 1024 * 1024;
const MAX_GLB_TRIANGLES = 30000;

function readJpegDimensions(buf) {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8 || buf[2] !== 0xff) {
    return null;
  }
  let offset = 2;
  while (offset + 9 < buf.length) {
    if (buf[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = buf[offset + 1];
    // SOF0..SOF3, SOF5..SOF7, SOF9..SOF11, SOF13..SOF15
    const isSof =
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf);
    if (isSof) {
      const height = buf.readUInt16BE(offset + 5);
      const width = buf.readUInt16BE(offset + 7);
      return { width, height };
    }
    if (marker === 0xd9 || marker === 0xda) {
      break;
    }
    const segLen = buf.readUInt16BE(offset + 2);
    if (segLen < 2) break;
    offset += 2 + segLen;
  }
  return null;
}

function countGlbTriangles(buf) {
  if (buf.length < 20) {
    throw new Error('GLB too short (< 20 bytes)');
  }
  const magic = buf.toString('ascii', 0, 4);
  if (magic !== 'glTF') {
    throw new Error(`Invalid GLB magic "${magic}" (expected "glTF")`);
  }
  const jsonChunkLength = buf.readUInt32LE(12);
  const jsonChunkType = buf.readUInt32LE(16);
  if (jsonChunkType !== 0x4e4f534a) {
    throw new Error('First GLB chunk is not JSON');
  }
  const jsonStart = 20;
  const jsonEnd = jsonStart + jsonChunkLength;
  const MAX_JSON_CHUNK = 8 * 1024 * 1024;
  if (jsonChunkLength === 0 || jsonChunkLength > MAX_JSON_CHUNK) {
    throw new Error('Suspicious GLB JSON chunk length: ' + jsonChunkLength);
  }
  if (jsonEnd > buf.length) {
    throw new Error('GLB JSON chunk exceeds file size');
  }
  const gltf = JSON.parse(buf.toString('utf8', jsonStart, jsonEnd));
  const buffers = Array.isArray(gltf.buffers) ? gltf.buffers : [];
  const meshes = Array.isArray(gltf.meshes) ? gltf.meshes : [];
  const hasInternalBuffer = buffers.some((b) => b && !b.uri);
  const meshesNeedBuffer = meshes.some(
    (m) =>
      Array.isArray(m && m.primitives) &&
      m.primitives.some(
        (p) =>
          p &&
          (typeof p.indices === 'number' ||
            (p.attributes && typeof p.attributes.POSITION === 'number')),
      ),
  );
  if (hasInternalBuffer || (meshesNeedBuffer && buffers.length === 0)) {
    const binHeaderOffset = jsonEnd;
    if (binHeaderOffset + 8 > buf.length) {
      throw new Error('GLB BIN chunk missing (referenced by buffers/meshes)');
    }
    const binChunkLength = buf.readUInt32LE(binHeaderOffset);
    const binChunkType = buf.readUInt32LE(binHeaderOffset + 4);
    if (binChunkType !== 0x004e4942 || binHeaderOffset + 8 + binChunkLength > buf.length) {
      throw new Error('GLB BIN chunk invalid or truncated');
    }
  }
  const accessors = Array.isArray(gltf.accessors) ? gltf.accessors : [];

  let triangles = 0;
  for (const mesh of meshes) {
    for (const prim of mesh.primitives || []) {
      const mode = prim.mode === undefined ? 4 : prim.mode; // 4 = TRIANGLES
      const count =
        typeof prim.indices === 'number' && accessors[prim.indices]
          ? accessors[prim.indices].count
          : prim.attributes && typeof prim.attributes.POSITION === 'number' && accessors[prim.attributes.POSITION]
            ? accessors[prim.attributes.POSITION].count
            : 0;
      if (mode === 4) {
        triangles += Math.floor(count / 3);
      } else if (mode === 5 || mode === 6) {
        // TRIANGLE_STRIP or TRIANGLE_FAN
        triangles += Math.max(0, count - 2);
      }
    }
  }
  return triangles;
}

function walkGlbFiles(dir, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkGlbFiles(full, acc);
    } else if (entry.name.toLowerCase().endsWith('.glb')) {
      acc.push(full);
    }
  }
  return acc;
}

const errors = [];

// 1. Validate all 10 real animal photographs
for (const id of CHARACTER_IDS) {
  const filePath = path.join(REAL_ANIMALS_DIR, `${id}.jpg`);
  if (!fs.existsSync(filePath)) {
    errors.push(`Missing real animal photo: ${path.relative(ROOT, filePath)}`);
    continue;
  }
  const stat = fs.statSync(filePath);
  if (stat.size <= 0 || stat.size > MAX_PHOTO_BYTES) {
    errors.push(
      `${id}.jpg size ${stat.size}B exceeds limit (must be 1..${MAX_PHOTO_BYTES}B)`,
    );
  }
  const buf = fs.readFileSync(filePath);
  const dims = readJpegDimensions(buf);
  if (!dims) {
    errors.push(`${id}.jpg is not a valid JPEG file`);
  } else if (dims.width !== REQUIRED_PHOTO_DIM || dims.height !== REQUIRED_PHOTO_DIM) {
    errors.push(
      `${id}.jpg dimensions ${dims.width}x${dims.height} (expected ${REQUIRED_PHOTO_DIM}x${REQUIRED_PHOTO_DIM})`,
    );
  }
}

// 2. Validate any bundled GLB models
const glbFiles = walkGlbFiles(path.join(ROOT, 'assets'));
for (const glbPath of glbFiles) {
  const rel = path.relative(ROOT, glbPath);
  const stat = fs.statSync(glbPath);
  if (stat.size > MAX_GLB_BYTES) {
    errors.push(`${rel} size ${(stat.size / (1024 * 1024)).toFixed(2)}MB exceeds 5MB limit`);
  }
  try {
    const tris = countGlbTriangles(fs.readFileSync(glbPath));
    if (tris > MAX_GLB_TRIANGLES) {
      errors.push(`${rel} triangle count ${tris} exceeds ${MAX_GLB_TRIANGLES} limit`);
    }
  } catch (err) {
    errors.push(`${rel} parse failed: ${err.message}`);
  }
}

if (errors.length > 0) {
  console.error('Asset validation failed:');
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log(
  `Asset validation passed: ${CHARACTER_IDS.length} real-animal photos (800x800 JPEG <= 150KB), ${glbFiles.length} GLB model(s) checked (<= 5MB, <= 30k tris).`,
);
