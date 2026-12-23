import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Speech from 'expo-speech';
import { AppState, type AppStateStatus } from 'react-native';

export type SupportedLanguage = 'en' | 'hi' | 'kn' | 'ta' | 'te' | 'es';

export const LANGUAGE_META: Record<
  SupportedLanguage,
  {
    label: string;
    nativeLabel: string;
    greeting: string;
    appleWord: string;
    applePhonetic: string;
    bcp47: string;
  }
> = {
  en: {
    label: 'English',
    nativeLabel: 'English',
    greeting: 'Hello!',
    appleWord: 'Apple',
    applePhonetic: 'AP-ul',
    bcp47: 'en-IN',
  },
  hi: {
    label: 'Hindi',
    nativeLabel: 'हिन्दी',
    greeting: 'नमस्ते!',
    appleWord: 'सेब',
    applePhonetic: 'Seb',
    bcp47: 'hi-IN',
  },
  kn: {
    label: 'Kannada',
    nativeLabel: 'ಕನ್ನಡ',
    greeting: 'ನಮಸ್ಕಾರ!',
    appleWord: 'ಸೇಬು',
    applePhonetic: 'Sebu',
    bcp47: 'kn-IN',
  },
  ta: {
    label: 'Tamil',
    nativeLabel: 'தமிழ்',
    greeting: 'வணக்கம்!',
    appleWord: 'ஆப்பிள்',
    applePhonetic: 'Aappil',
    bcp47: 'ta-IN',
  },
  te: {
    label: 'Telugu',
    nativeLabel: 'తెలుగు',
    greeting: 'నమస్కారం!',
    appleWord: 'ఆపిల్',
    applePhonetic: 'Aapil',
    bcp47: 'te-IN',
  },
  es: {
    label: 'Spanish',
    nativeLabel: 'Español',
    greeting: '¡Hola!',
    appleWord: 'Manzana',
    applePhonetic: 'mahn-SAH-nah',
    bcp47: 'es-ES',
  },
};

let audioModeConfigured = false;
let speechSeq = 0;
let activePlayer: AudioPlayer | null = null;
let appStateSub: { remove: () => void } | null = null;
let voiceLangCache: Set<string> | null = null;

function ensureAppStateStopListener(): void {
  if (appStateSub) return;
  appStateSub = AppState.addEventListener('change', (state: AppStateStatus) => {
    if (state !== 'active') {
      void stopSpeech();
    }
  });
}

async function ensurePlaybackMode(): Promise<void> {
  ensureAppStateStopListener();
  if (audioModeConfigured) return;
  try {
    await setAudioModeAsync({
      playsInSilentMode: true,
      allowsRecording: false,
    });
    audioModeConfigured = true;
  } catch {
    // Graceful no-op on web or simulators without audio hardware.
  }
}

function disposeActivePlayer(): void {
  if (activePlayer) {
    try {
      activePlayer.pause();
      activePlayer.remove();
    } catch {
      // Ignore already-disposed native handles.
    }
    activePlayer = null;
  }
}

/**
 * Runtime offline voice detection using Speech.getAvailableVoicesAsync().
 * Never hardcodes platform-specific voice IDs. Empty voice lists (web/simulators)
 * are treated optimistically and not permanently cached so newly downloaded packs register.
 */
export async function detectVoiceAvailability(
  lang: SupportedLanguage,
): Promise<{ available: boolean; fallbackToEnglish: boolean; languageTag: string }> {
  const targetPrefix = LANGUAGE_META[lang].bcp47.toLowerCase().split(/[-_]/)[0];
  try {
    if (!voiceLangCache || voiceLangCache.size === 0) {
      const voices = await Speech.getAvailableVoicesAsync();
      if (voices.length > 0) {
        voiceLangCache = new Set(
          voices.map((v) => v.language.toLowerCase().split(/[-_]/)[0]),
        );
      } else {
        return {
          available: true,
          fallbackToEnglish: false,
          languageTag: LANGUAGE_META[lang].bcp47,
        };
      }
    }
    const hasVoice = voiceLangCache.has(targetPrefix);
    return {
      available: hasVoice,
      fallbackToEnglish: !hasVoice && lang !== 'en',
      languageTag: hasVoice ? LANGUAGE_META[lang].bcp47 : 'en-IN',
    };
  } catch {
    return {
      available: true,
      fallbackToEnglish: false,
      languageTag: LANGUAGE_META[lang].bcp47,
    };
  }
}

export async function isLanguageVoiceAvailable(lang: SupportedLanguage): Promise<boolean> {
  const status = await detectVoiceAvailability(lang);
  return status.available;
}

export async function stopSpeech(): Promise<void> {
  speechSeq += 1;
  disposeActivePlayer();
  try {
    await Speech.stop();
  } catch {
    // No-op.
  }
}

/**
 * Offline bilingual voiceover helper with monotonic cancellation token so rapid
 * taps or screen exits never overlap or leak orphaned utterances.
 */
export async function speakPrompt(
  text: string,
  options?: {
    language?: SupportedLanguage;
    soundEnabled?: boolean;
    gentlePacing?: boolean;
    rate?: number;
    pitch?: number;
    onDone?: () => void;
    onStopped?: () => void;
    onError?: () => void;
    onMissingVoice?: (lang: SupportedLanguage) => void;
    onBoundaryChar?: (charIndex: number, charLength: number) => void;
  },
): Promise<boolean> {
  if (options?.soundEnabled === false) return false;
  const language = options?.language ?? 'en';
  const mySeq = ++speechSeq;
  const baseRate = options?.gentlePacing ? 0.8 : 0.9;

  disposeActivePlayer();
  await ensurePlaybackMode();
  if (mySeq !== speechSeq) return false;

  try {
    const speaking = await Speech.isSpeakingAsync();
    if (mySeq !== speechSeq) return false;
    if (speaking) {
      await Speech.stop();
      if (mySeq !== speechSeq) return false;
    }

    const voiceStatus = await detectVoiceAvailability(language);
    if (mySeq !== speechSeq) return false;
    if (voiceStatus.fallbackToEnglish) {
      options?.onMissingVoice?.(language);
    }
    const bcp47 = voiceStatus.languageTag;

    Speech.speak(text, {
      language: bcp47,
      rate: options?.rate ?? baseRate,
      pitch: options?.pitch ?? 1.04,
      onDone: () => {
        if (mySeq === speechSeq) options?.onDone?.();
      },
      onStopped: () => {
        if (mySeq === speechSeq) options?.onStopped?.();
      },
      onError: () => {
        if (mySeq === speechSeq) options?.onError?.();
      },
      onBoundary: options?.onBoundaryChar
        ? (ev: unknown) => {
            if (mySeq !== speechSeq) return;
            if (
              ev &&
              typeof ev === 'object' &&
              'charIndex' in ev &&
              typeof (ev as { charIndex?: unknown }).charIndex === 'number'
            ) {
              const typed = ev as { charIndex: number; charLength?: unknown };
              options.onBoundaryChar?.(
                typed.charIndex,
                typeof typed.charLength === 'number' ? typed.charLength : 1,
              );
            }
          }
        : undefined,
    });
    return true;
  } catch {
    if (mySeq === speechSeq) options?.onError?.();
    return false;
  }
}

export async function speakBilingualPair(
  englishText: string,
  homeText: string,
  homeLang: SupportedLanguage,
  options?: { gentlePacing?: boolean; soundEnabled?: boolean; onDone?: () => void },
): Promise<void> {
  if (options?.soundEnabled === false) return;
  const mySeq = ++speechSeq;
  const rate = options?.gentlePacing ? 0.8 : 0.88;

  disposeActivePlayer();
  await ensurePlaybackMode();
  if (mySeq !== speechSeq) return;

  try {
    const speaking = await Speech.isSpeakingAsync();
    if (mySeq !== speechSeq) return;
    if (speaking) {
      await Speech.stop();
      if (mySeq !== speechSeq) return;
    }

    Speech.speak(englishText, {
      language: 'en-IN',
      rate,
      pitch: 1.04,
      onDone: () => {
        if (mySeq !== speechSeq) return;
        if (homeLang === 'en') {
          options?.onDone?.();
          return;
        }
        Speech.speak(homeText, {
          language: LANGUAGE_META[homeLang].bcp47,
          rate,
          pitch: 1.04,
          onDone: () => {
            if (mySeq === speechSeq) options?.onDone?.();
          },
          onError: () => {
            if (mySeq === speechSeq) options?.onDone?.();
          },
        });
      },
      onError: () => {
        if (mySeq === speechSeq) options?.onDone?.();
      },
    });
  } catch {
    if (mySeq === speechSeq) options?.onDone?.();
  }
}

export async function playBundledClipOrSpeak(
  assetModuleId: number | null,
  fallbackText: string,
  language: SupportedLanguage,
  soundEnabled: boolean,
  gentlePacing?: boolean,
): Promise<void> {
  if (!soundEnabled) return;
  if (assetModuleId === null) {
    await speakPrompt(fallbackText, { language, soundEnabled, gentlePacing });
    return;
  }
  await stopSpeech();
  await ensurePlaybackMode();
  try {
    const player = createAudioPlayer(assetModuleId);
    activePlayer = player;
    const sub = player.addListener('playbackStatusUpdate', (status) => {
      if (status.didJustFinish) {
        sub.remove();
        if (activePlayer === player) {
          disposeActivePlayer();
        } else {
          player.remove();
        }
      }
    });
    player.play();
  } catch {
    disposeActivePlayer();
    await speakPrompt(fallbackText, { language, soundEnabled, gentlePacing });
  }
}
