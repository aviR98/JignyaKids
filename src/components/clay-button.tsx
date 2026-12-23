import * as Haptics from 'expo-haptics';
import type { ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { AppIcon, type AppIconName } from '@/components/app-icon';
import { useAppStore } from '@/store/useAppStore';
import {
  clay,
  getDyslexiaTextStyle,
  getThemePalette,
  motion,
  radius,
  spacing,
  touchTarget,
  typography,
} from '@/theme/tokens';

export type ClayButtonVariant =
  | 'primary'
  | 'success'
  | 'play'
  | 'sky'
  | 'magic'
  | 'surface'
  | 'bedtime';

export type ClayButtonSize = 'sm' | 'md' | 'lg';

export type ClayButtonProps = {
  label?: string;
  children?: ReactNode;
  variant?: ClayButtonVariant;
  size?: ClayButtonSize;
  icon?: AppIconName;
  iconPosition?: 'left' | 'right';
  disabled?: boolean;
  fullWidth?: boolean;
  accessibilityLabel?: string;
  testID?: string;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  onPress?: () => void;
  onLongPress?: () => void;
};

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

export function ClayButton({
  label,
  children,
  variant = 'primary',
  size = 'md',
  icon,
  iconPosition = 'left',
  disabled = false,
  fullWidth = false,
  accessibilityLabel,
  testID,
  style,
  contentStyle,
  textStyle,
  onPress,
  onLongPress,
}: ClayButtonProps) {
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const dyslexiaSpacing = useAppStore((s) => s.dyslexiaSpacing);
  const systemReducedMotion = useReducedMotion();
  const reduced = calmFocusMode || systemReducedMotion;
  const theme = getThemePalette(calmFocusMode);

  const lipDepth =
    size === 'sm' ? clay.lipDepthSm : size === 'lg' ? clay.lipDepthLarge : clay.lipDepth;
  const pressedDepth = useSharedValue(0);

  const variantColors = {
    primary: { bg: theme.primary, lip: theme.primaryLip, text: theme.primaryText },
    success: { bg: theme.success, lip: theme.successLip, text: theme.successText },
    play: { bg: theme.play, lip: theme.playLip, text: theme.playText },
    sky: { bg: theme.sky, lip: theme.skyLip, text: theme.skyText },
    magic: { bg: theme.magic, lip: theme.magicLip, text: theme.magicText },
    surface: { bg: theme.surface, lip: theme.surfaceLip, text: theme.text },
    bedtime: {
      bg: theme.bedtimeSurface,
      lip: theme.bedtimeStart,
      text: theme.bedtimeText,
    },
  }[variant];

  const bgColor = disabled ? theme.disabledSurface : variantColors.bg;
  const lipColor = disabled ? theme.disabledLip : variantColors.lip;
  const fgColor = disabled ? theme.disabledText : variantColors.text;
  const borderRadius =
    size === 'sm' ? radius.md : size === 'lg' ? radius.xl : radius.lg;
  const minHeight =
    size === 'sm' ? 52 : size === 'lg' ? touchTarget.comfortable : touchTarget.min;
  const showSpecularHighlight = !calmFocusMode && !disabled && variant !== 'bedtime';

  const capAnimatedStyle = useAnimatedStyle(() => {
    const travel = reduced ? pressedDepth.get() * 2 : pressedDepth.get() * lipDepth;
    return { transform: [{ translateY: travel }] };
  });

  const handlePressIn = () => {
    if (disabled) return;
    if (!reduced) {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    pressedDepth.set(
      withTiming(1, { duration: motion.pressDurationMs, easing: EASE_OUT }),
    );
  };

  const handlePressOut = () => {
    if (reduced) {
      pressedDepth.set(withTiming(0, { duration: motion.fastMs, easing: EASE_OUT }));
    } else {
      pressedDepth.set(withSpring(0, motion.claySpring));
    }
  };

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      onLongPress={onLongPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      hitSlop={size === 'sm' ? 6 : 0}
      pressRetentionOffset={16}
      style={[
        styles.wrapper,
        fullWidth && styles.fullWidth,
        {
          minHeight: minHeight + lipDepth,
          minWidth: touchTarget.min,
        },
        style,
      ]}
    >
      <View
        style={[
          styles.lipBase,
          {
            top: lipDepth,
            backgroundColor: lipColor,
            borderRadius,
            boxShadow: calmFocusMode || disabled ? undefined : clay.buttonShadow,
          },
        ]}
      />
      <Animated.View
        style={[
          styles.cap,
          capAnimatedStyle,
          {
            minHeight,
            marginBottom: lipDepth,
            backgroundColor: bgColor,
            borderRadius,
            borderWidth: variant === 'surface' ? 1.5 : 0,
            borderColor: theme.borderSubtle,
            borderTopColor: showSpecularHighlight ? 'rgba(255,255,255,0.65)' : theme.borderSubtle,
            borderTopWidth: showSpecularHighlight ? 2 : variant === 'surface' ? 1.5 : 0,
            paddingHorizontal:
              size === 'sm' ? spacing.md : size === 'lg' ? spacing.xl : spacing.lg,
            paddingVertical:
              size === 'sm' ? spacing.xs + 2 : size === 'lg' ? spacing.md : spacing.sm + 2,
          },
          contentStyle,
        ]}
      >
        {children ?? (
          <View style={styles.row}>
            {icon && iconPosition === 'left' ? (
              <AppIcon
                name={icon}
                size={size === 'sm' ? 18 : size === 'lg' ? 24 : 20}
                color={fgColor}
              />
            ) : null}
            {label ? (
              <Text
                maxFontSizeMultiplier={1.25}
                style={[
                  typography.button,
                  size === 'sm' && styles.smallText,
                  size === 'lg' && styles.largeText,
                  getDyslexiaTextStyle(
                    dyslexiaSpacing,
                    size === 'sm' ? 20 : 24,
                  ),
                  { color: fgColor },
                  textStyle,
                ]}
              >
                {label}
              </Text>
            ) : null}
            {icon && iconPosition === 'right' ? (
              <AppIcon
                name={icon}
                size={size === 'sm' ? 18 : size === 'lg' ? 24 : 20}
                color={fgColor}
              />
            ) : null}
          </View>
        )}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
    justifyContent: 'flex-start',
  },
  fullWidth: {
    width: '100%',
  },
  lipBase: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderCurve: 'continuous',
  },
  cap: {
    alignItems: 'center',
    justifyContent: 'center',
    borderCurve: 'continuous',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  smallText: {
    fontSize: 15,
    lineHeight: 20,
  },
  largeText: {
    fontSize: 20,
    lineHeight: 24,
  },
});
