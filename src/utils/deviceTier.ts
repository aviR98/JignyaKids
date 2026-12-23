import * as Device from 'expo-device';

export type DeviceTier = 'low' | 'mid' | 'high';

export type DevicePerformanceProfile = {
  tier: DeviceTier;
  dpr: number;
  shadows: boolean;
  lowPoly: boolean;
};

const LOW_MEM_BYTES = 3.5 * 1024 * 1024 * 1024;
const HIGH_MEM_BYTES = 6 * 1024 * 1024 * 1024;

/**
 * Auto-detects device capability via expo-device so low-to-mid Android tablets
 * stay smooth at 30–60fps without manual quality toggles.
 */
export function getDevicePerformanceTier(): DevicePerformanceProfile {
  const mem = Device.totalMemory;
  const year = Device.deviceYearClass;

  const isLowMem = typeof mem === 'number' && mem > 0 && mem < LOW_MEM_BYTES;
  const isOlderYear = typeof year === 'number' && year > 0 && year <= 2020;

  if (isLowMem || isOlderYear) {
    return {
      tier: 'low',
      dpr: 1,
      shadows: false,
      lowPoly: true,
    };
  }

  const isHighMem = typeof mem === 'number' && mem >= HIGH_MEM_BYTES;
  const isModernYear = typeof year === 'number' && year >= 2023;

  if (isHighMem && isModernYear) {
    return {
      tier: 'high',
      dpr: 2,
      shadows: true,
      lowPoly: false,
    };
  }

  return {
    tier: 'mid',
    dpr: 1.5,
    shadows: false,
    lowPoly: false,
  };
}
