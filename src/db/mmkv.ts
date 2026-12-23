import { createMMKV } from 'react-native-mmkv';
import type { StateStorage } from 'zustand/middleware';

/**
 * Synchronous local-only MMKV storage (v4 Nitro module).
 * Never stores PII transmitted off-device.
 */
export const mmkv = createMMKV({
  id: 'jignyakids-settings-v1',
});

export const zustandMMKVStorage: StateStorage = {
  getItem: (name: string): string | null => {
    const value = mmkv.getString(name);
    return value ?? null;
  },
  setItem: (name: string, value: string): void => {
    mmkv.set(name, value);
  },
  removeItem: (name: string): void => {
    mmkv.remove(name);
  },
};
