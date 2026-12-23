import { Asset } from 'expo-asset';

/**
 * Resolves a character `modelUrl` into a loadable URI string.
 * - string → passed through unchanged (remote URL / file URI)
 * - number → bundled asset module id (`require('./x.glb')`), resolved via expo-asset
 * - null → no GLB available
 */
export function resolveModelUri(src: string | number | null): string | null {
  if (src === null) return null;
  if (typeof src === 'string') return src.length > 0 ? src : null;
  const uri = Asset.fromModule(src).uri;
  return uri.length > 0 ? uri : null;
}
