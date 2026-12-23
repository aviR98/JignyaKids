import { DMMono_500Medium } from '@expo-google-fonts/dm-mono';
import {
  Fredoka_600SemiBold,
  Fredoka_700Bold,
  useFonts,
} from '@expo-google-fonts/fredoka';
import {
  Nunito_600SemiBold,
  Nunito_700Bold,
} from '@expo-google-fonts/nunito';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { AppState, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useReducedMotion } from 'react-native-reanimated';

import { BedtimeOverlay } from '@/components/bedtime-overlay';
import { SplashIntroOverlay } from '@/components/splash-intro-overlay';
import { ensureLocalDatabaseReady } from '@/db/sqlite';
import { initializeAnonymousPurchases } from '@/services/purchases';
import { useAppStore } from '@/store/useAppStore';
import { getThemePalette } from '@/theme/tokens';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const startSessionIfNeeded = useAppStore((s) => s.startSessionIfNeeded);
  const ensureDailyRollover = useAppStore((s) => s.ensureDailyRollover);
  const systemReducedMotion = useReducedMotion();
  const theme = getThemePalette(calmFocusMode);
  const [dbReady, setDbReady] = useState(false);
  const [showSplashIntro, setShowSplashIntro] = useState(true);

  const [fontsLoaded, fontError] = useFonts({
    Fredoka_600SemiBold,
    Fredoka_700Bold,
    Nunito_600SemiBold,
    Nunito_700Bold,
    DMMono_500Medium,
  });

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await ensureLocalDatabaseReady();
        await initializeAnonymousPurchases();
      } catch {
        // Keep app usable even if an optional native subsystem is unavailable.
      } finally {
        startSessionIfNeeded();
        ensureDailyRollover();
        if (active) {
          setDbReady(true);
        }
      }
    })();

    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        ensureDailyRollover();
      }
    });

    return () => {
      active = false;
      sub.remove();
    };
  }, [startSessionIfNeeded, ensureDailyRollover]);

  const ready = dbReady && (fontsLoaded || Boolean(fontError));

  useEffect(() => {
    if (ready) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [ready]);

  if (!ready) {
    return null;
  }

  return (
    <GestureHandlerRootView style={[styles.root, { backgroundColor: theme.canvasWarm }]}>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.canvasWarm },
          animation: calmFocusMode || systemReducedMotion ? 'fade' : 'default',
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="(tabs)" options={{ animation: 'none' }} />
        <Stack.Screen name="profile-switcher" options={{ presentation: 'modal' }} />
        <Stack.Screen name="game/sort-match" />
        <Stack.Screen name="game/tracing" />
        <Stack.Screen name="game/storybook" />
        <Stack.Screen name="game/rhyme-recital" />
        <Stack.Screen name="game/visual-logic" />
        <Stack.Screen name="game/picture-jigsaw" />
        <Stack.Screen name="game/image-flashcard" />
        <Stack.Screen name="game/word-flashcard" />
        <Stack.Screen name="game/victory" />
        <Stack.Screen name="game/co-play" />
        <Stack.Screen name="settings/bilingual" />
        <Stack.Screen name="settings/calm-focus" />
        <Stack.Screen name="parent/dashboard" options={{ presentation: 'modal' }} />
        <Stack.Screen name="parent/offline-status" />
        <Stack.Screen name="parent/share-hub" />
        <Stack.Screen name="parent/consent" />
        <Stack.Screen name="(dev)/character-showcase" />
        <Stack.Screen name="+not-found" />
      </Stack>
      <BedtimeOverlay />
      {showSplashIntro ? (
        <SplashIntroOverlay onFinish={() => setShowSplashIntro(false)} />
      ) : null}
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
