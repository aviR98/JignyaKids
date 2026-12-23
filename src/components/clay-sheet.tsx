import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppStore } from '@/store/useAppStore';
import { clay, getThemePalette, radius, spacing } from '@/theme/tokens';

export type ClaySheetProps = {
  visible: boolean;
  onDismiss: () => void;
  children: ReactNode;
};

/**
 * Reliable cross-platform bottom sheet modal for toy-box interactive controls.
 * Avoids the @expo/ui 58 Android ModalBottomSheet separate-Dialog touch interception bug,
 * supports keyboard avoidance on both iOS and Android, and caps height with scrolling.
 */
export function ClaySheet({ visible, onDismiss, children }: ClaySheetProps) {
  const insets = useSafeAreaInsets();
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const systemReduced = useReducedMotion();
  const theme = getThemePalette(calmFocusMode);

  return (
    <Modal
      visible={visible}
      transparent
      animationType={calmFocusMode || systemReduced ? 'fade' : 'slide'}
      onRequestClose={onDismiss}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        behavior={process.env.EXPO_OS === 'ios' ? 'padding' : 'height'}
        style={styles.root}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close sheet"
          onPress={onDismiss}
          style={[styles.scrim, { backgroundColor: theme.scrim }]}
        />

        <View
          accessibilityViewIsModal
          style={[
            styles.sheet,
            {
              backgroundColor: theme.canvasWarm,
              borderColor: theme.borderSubtle,
              paddingBottom: Math.max(insets.bottom, spacing.md) + spacing.md,
              boxShadow: clay.modalShadow,
            },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: theme.borderSubtle }]} />
          <ScrollView
            bounces={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.scrollContent}
          >
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  scrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(30, 41, 59, 0.55)',
  },
  sheet: {
    maxHeight: '85%',
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    borderCurve: 'continuous',
    borderTopWidth: 2,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm + 4,
    gap: spacing.sm,
  },
  handle: {
    width: 44,
    height: 5,
    borderRadius: radius.full,
    alignSelf: 'center',
    marginBottom: spacing.xs,
  },
  scrollContent: {
    gap: spacing.md,
    paddingBottom: spacing.xs,
  },
});
