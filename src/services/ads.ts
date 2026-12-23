export type AdAdapterStatus = {
  supported: boolean;
  reason: string;
};

/**
 * Default ads module shell (strictly disabled).
 * Platform-specific overrides handle Android-only gating while iOS Apple Kids builds exclude ads entirely.
 */
export function getKidsAdStatus(): AdAdapterStatus {
  return {
    supported: false,
    reason: 'Ads are disabled in this build.',
  };
}
