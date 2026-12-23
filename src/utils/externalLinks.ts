import { Linking } from 'react-native';

/**
 * Safely opens an external HTTPS URL after checking OS handler support.
 * Callers MUST guard kid-facing invocations behind <ParentalGate />.
 */
export async function openExternalUrlSafely(
  url: string,
): Promise<{ ok: boolean; error?: string }> {
  try {
    const supported = await Linking.canOpenURL(url);
    if (!supported) {
      return {
        ok: false,
        error: 'No browser or compatible app is available to open this link.',
      };
    }
    await Linking.openURL(url);
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: 'Unable to open link right now. Check your connection and try again.',
    };
  }
}
