import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { listChildProfiles } from '@/db/sqlite';
import { useAppStore } from '@/store/useAppStore';
import { getThemePalette } from '@/theme/tokens';

/**
 * Zero Login Wall entry:
 * - First launch -> Personalized Onboarding (-> VPC Consent -> Adventure World Map)
 * - Returning multi-child households (with saved profiles) -> Profile Switcher
 * - Returning single-child -> Adventure World Map
 */
export default function IndexRoute() {
  const onboardingCompleted = useAppStore((s) => s.onboardingCompleted);
  const activeChildId = useAppStore((s) => s.activeChildId);
  const saveLocalProgress = useAppStore((s) => s.consentFlags.saveLocalProgress);
  const vpcCompleted = useAppStore((s) => s.consentFlags.vpcCompleted);
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const theme = getThemePalette(calmFocusMode);

  const [target, setTarget] = useState<
    '/onboarding' | '/parent/consent' | '/profile-switcher' | '/(tabs)/map' | null
  >(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!onboardingCompleted || !activeChildId) {
        if (alive) setTarget('/onboarding');
        return;
      }
      if (!vpcCompleted) {
        if (alive) setTarget('/parent/consent');
        return;
      }
      if (saveLocalProgress) {
        try {
          const profiles = await listChildProfiles();
          if (!alive) return;
          if (profiles.length > 1) {
            setTarget('/profile-switcher');
            return;
          }
        } catch {
          // Fall through cleanly to map.
        }
      }
      if (alive) setTarget('/(tabs)/map');
    })();
    return () => {
      alive = false;
    };
  }, [onboardingCompleted, activeChildId, saveLocalProgress, vpcCompleted]);

  if (!target) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: theme.canvasWarm,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <ActivityIndicator size="large" color={theme.sky} />
      </View>
    );
  }

  return <Redirect href={target} />;
}
