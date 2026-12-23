import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ClayButton } from '@/components/clay-button';
import { JiggyMascot } from '@/components/jiggy-mascot';
import { useAppStore } from '@/store/useAppStore';
import { getThemePalette, spacing, typography } from '@/theme/tokens';

export default function NotFoundScreen() {
  const insets = useSafeAreaInsets();
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const onboardingCompleted = useAppStore((s) => s.onboardingCompleted);
  const theme = getThemePalette(calmFocusMode);

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.canvasWarm,
          paddingTop: insets.top + spacing.xl,
          paddingBottom: insets.bottom + spacing.xl,
        },
      ]}
    >
      <JiggyMascot mood="curious" size="lg" circular message="Oops! Let's head back to the map!" />
      <Text style={[typography.title, { color: theme.text, textAlign: 'center' }]}>
        Page Not Found
      </Text>
      <ClayButton
        variant="primary"
        size="lg"
        icon="map"
        label={onboardingCompleted ? 'Back to Play Map' : 'Start Adventure'}
        onPress={() => router.replace(onboardingCompleted ? '/(tabs)/map' : '/onboarding')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    gap: spacing.lg,
  },
});
