import { router, usePathname } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon, type AppIconName } from '@/components/app-icon';
import { useAppStore } from '@/store/useAppStore';
import { clay, getThemePalette, radius, spacing, touchTarget, typography } from '@/theme/tokens';

type TabItem = {
  href: '/(tabs)/map' | '/(tabs)/pet-room' | '/(tabs)/quests';
  paths: readonly string[];
  label: string;
  icon: AppIconName;
  testID?: string;
};

const TABS: TabItem[] = [
  { href: '/(tabs)/map', paths: ['/map', '/(tabs)/map'], label: 'Play Map', icon: 'map', testID: 'tab-map' },
  {
    href: '/(tabs)/pet-room',
    paths: ['/pet-room', '/(tabs)/pet-room'],
    label: 'Pet Room',
    icon: 'pets',
    testID: 'tab-pet-room',
  },
  { href: '/(tabs)/quests', paths: ['/quests', '/(tabs)/quests'], label: 'Quests', icon: 'trophy', testID: 'tab-quests' },
];

/**
 * Floating 3D claymorphic bottom pill bar with exact pathname matching
 * and active-tab press guard so scroll state is preserved.
 */
export function ClayTabBar() {
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const theme = getThemePalette(calmFocusMode);

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.outer,
        { bottom: Math.max(insets.bottom, spacing.sm) + 4 },
      ]}
    >
      <View
        style={[
          styles.pill,
          {
            backgroundColor: theme.surface,
            borderColor: theme.borderSubtle,
            boxShadow: calmFocusMode ? undefined : clay.buttonShadow,
          },
        ]}
      >
        {TABS.map((tab) => {
          const active = tab.paths.includes(pathname);
          return (
            <Pressable
              key={tab.href}
              testID={tab.testID}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={tab.label}
              onPress={() => {
                if (!active) router.navigate(tab.href);
              }}
              style={[
                styles.tabBtn,
                active && {
                  backgroundColor: theme.primary,
                  borderBottomColor: theme.primaryLip,
                  borderBottomWidth: 3,
                },
              ]}
            >
              <AppIcon
                name={tab.icon}
                size={22}
                color={active ? theme.primaryText : theme.textMuted}
              />
              <Text
                maxFontSizeMultiplier={1.2}
                style={[
                  typography.caption,
                  {
                    color: active ? theme.primaryText : theme.textMuted,
                  },
                ]}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    alignItems: 'center',
    zIndex: 40,
  },
  pill: {
    width: '100%',
    maxWidth: 420,
    flexDirection: 'row',
    borderRadius: radius.full,
    borderCurve: 'continuous',
    borderWidth: 2,
    borderBottomWidth: 5,
    padding: 6,
    gap: 6,
  },
  tabBtn: {
    flex: 1,
    minHeight: touchTarget.min,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: 6,
  },
});
