import Constants from 'expo-constants';

import type { AdAdapterStatus } from './ads';

/**
 * Conditional Android-only adapter.
 * Remains strictly a no-op unless ENABLE_ANDROID_ADS=true and a Play Families-certified,
 * non-personalized SDK is explicitly linked in a future release.
 */
export function getKidsAdStatus(): AdAdapterStatus {
  const enabled = Boolean(Constants.expoConfig?.extra?.androidAdsEnabled);
  if (!enabled) {
    return {
      supported: false,
      reason: 'Android Play Families ad slot is off in V1.',
    };
  }
  return {
    supported: true,
    reason: 'Opt-in Android-only non-personalized ad slot enabled (no AD_ID).',
  };
}
