import * as SecureStore from 'expo-secure-store';
import Purchases, {
  DEVICE_IDENTIFIER_COLLECTION_MODE,
  LOG_LEVEL,
  type CustomerInfo,
  type PurchasesPackage,
} from 'react-native-purchases';

const ENTITLEMENT_ID = 'jignyakids_family_pass';
const CACHED_ENTITLEMENT_KEY = 'jk_family_pass_active';

let configured = false;
let listenerRegistered = false;

function getPlatformApiKey(): string | null {
  if (process.env.EXPO_OS === 'ios') {
    return process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY ?? null;
  }
  if (process.env.EXPO_OS === 'android') {
    return process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY ?? null;
  }
  return null;
}

export function isPurchasesConfigured(): boolean {
  return configured;
}

export function hasPurchaseStoreKeys(): boolean {
  return process.env.EXPO_OS !== 'web' && Boolean(getPlatformApiKey());
}

async function cacheEntitlement(info: CustomerInfo): Promise<boolean> {
  const active = Boolean(info.entitlements.active[ENTITLEMENT_ID]);
  try {
    await SecureStore.setItemAsync(CACHED_ENTITLEMENT_KEY, active ? '1' : '0');
  } catch {
    // Non-fatal if keychain/keystore is momentarily locked.
  }
  return active;
}

/**
 * Configures RevenueCat strictly for anonymous receipt validation:
 * - Zero child PII sent
 * - FUNCTIONAL identifier collection (no IDFA, no Android AD_ID)
 * - Degrades safely when API keys are absent in local dev builds
 */
export async function initializeAnonymousPurchases(): Promise<boolean> {
  if (configured) return true;
  if (process.env.EXPO_OS === 'web') return false;

  const apiKey = getPlatformApiKey();
  if (!apiKey) {
    return false;
  }

  try {
    if (__DEV__) {
      await Purchases.setLogLevel(LOG_LEVEL.WARN);
    }
    Purchases.configure({
      apiKey,
      deviceIdentifierCollectionMode: DEVICE_IDENTIFIER_COLLECTION_MODE.FUNCTIONAL,
    });
    if (!listenerRegistered) {
      Purchases.addCustomerInfoUpdateListener((info) => {
        void cacheEntitlement(info);
      });
      listenerRegistered = true;
    }
    configured = true;
    return true;
  } catch {
    return false;
  }
}

export async function getFamilyPassOfferings(): Promise<{
  annual: PurchasesPackage | null;
  monthly: PurchasesPackage | null;
}> {
  if (!configured) {
    const ok = await initializeAnonymousPurchases();
    if (!ok) return { annual: null, monthly: null };
  }
  try {
    const offerings = await Purchases.getOfferings();
    const current = offerings.current;
    return {
      annual: current?.annual ?? null,
      monthly: current?.monthly ?? null,
    };
  } catch {
    return { annual: null, monthly: null };
  }
}

export async function purchaseFamilyPassPackage(
  pkg: PurchasesPackage,
): Promise<{ success: boolean; active: boolean; cancelled?: boolean; error?: string }> {
  try {
    const result = await Purchases.purchasePackage(pkg);
    const active = await cacheEntitlement(result.customerInfo);
    return { success: true, active };
  } catch (err) {
    const maybeErr = err as { userCancelled?: boolean; message?: string };
    if (maybeErr?.userCancelled) {
      return { success: false, active: false, cancelled: true };
    }
    return {
      success: false,
      active: false,
      error: maybeErr?.message ?? 'Unable to complete purchase right now.',
    };
  }
}

export async function hasFamilyPassEntitlement(): Promise<boolean> {
  if (process.env.EXPO_OS === 'web') return false;

  if (configured) {
    try {
      const info = await Purchases.getCustomerInfo();
      return await cacheEntitlement(info);
    } catch {
      // Fall back to cached local receipt state when offline.
    }
  }

  try {
    const cached = await SecureStore.getItemAsync(CACHED_ENTITLEMENT_KEY);
    return cached === '1';
  } catch {
    return false;
  }
}

export async function restoreFamilyPass(): Promise<boolean> {
  const ready = await initializeAnonymousPurchases();
  if (!ready) return hasFamilyPassEntitlement();

  try {
    const info = await Purchases.restorePurchases();
    return await cacheEntitlement(info);
  } catch {
    return hasFamilyPassEntitlement();
  }
}

export async function clearCachedEntitlement(): Promise<void> {
  if (process.env.EXPO_OS === 'web') return;
  try {
    await SecureStore.deleteItemAsync(CACHED_ENTITLEMENT_KEY);
  } catch {
    // Non-fatal if key does not exist.
  }
}
