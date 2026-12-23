import type { StateStorage } from 'zustand/middleware';

const memoryFallback = new Map<string, string>();

function getWebStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Blocked storage (private browsing / SSR static export).
  }
  return null;
}

export const zustandMMKVStorage: StateStorage = {
  getItem: (name: string): string | null => {
    const store = getWebStorage();
    if (store) {
      try {
        return store.getItem(name);
      } catch {
        return memoryFallback.get(name) ?? null;
      }
    }
    return memoryFallback.get(name) ?? null;
  },
  setItem: (name: string, value: string): void => {
    const store = getWebStorage();
    if (store) {
      try {
        store.setItem(name, value);
        return;
      } catch {
        // Fallback to memory.
      }
    }
    memoryFallback.set(name, value);
  },
  removeItem: (name: string): void => {
    const store = getWebStorage();
    if (store) {
      try {
        store.removeItem(name);
        return;
      } catch {
        // Fallback to memory.
      }
    }
    memoryFallback.delete(name);
  },
};
