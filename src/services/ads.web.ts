import type { AdAdapterStatus } from './ads';

export function getKidsAdStatus(): AdAdapterStatus {
  return {
    supported: false,
    reason: 'Ads are excluded on jignyakids.com static web.',
  };
}
