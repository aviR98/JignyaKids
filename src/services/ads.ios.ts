import type { AdAdapterStatus } from './ads';

/**
 * Strictly excluded on iOS Apple Kids Category builds (APP_STORE_TARGET=APPLE_KIDS).
 * Never imports or links AdMob native modules on iOS.
 */
export function getKidsAdStatus(): AdAdapterStatus {
  return {
    supported: false,
    reason: 'Excluded on iOS Apple Kids builds.',
  };
}
