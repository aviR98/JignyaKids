import { router } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon, type AppIconName } from '@/components/app-icon';
import { AVATAR_OPTIONS, AvatarBadge } from '@/components/avatar-badge';
import { ClayButton } from '@/components/clay-button';
import { JiggyMascot } from '@/components/jiggy-mascot';
import { SpeakerButton } from '@/components/speaker-button';
import {
  ageYearsToBand,
  useAppStore,
  type ExplorerAvatarId,
  type SuperpowerFocus,
} from '@/store/useAppStore';
import { WORLD_THEMES, getWorldTheme } from '@/theme/worldThemes';
import type { WorldThemeId } from '@/engine/worldTrail';
import { speakPrompt } from '@/services/audio';
import {
  clay,
  fonts,
  getDyslexiaTextStyle,
  getThemePalette,
  radius,
  spacing,
  touchTarget,
  typography,
} from '@/theme/tokens';

const AGE_PILLS = [3, 4, 5, 6, 7, 8, 9] as const;

const FOCUS_OPTIONS: {
  id: SuperpowerFocus;
  title: string;
  subtitle: string;
  icon: AppIconName;
  color: string;
}[] = [
  {
    id: 'reading',
    title: 'Reading & Phonics',
    subtitle: 'SH/CH sounds, tracing & stories',
    icon: 'book',
    color: '#1B76AD',
  },
  {
    id: 'math',
    title: 'Speedy Math',
    subtitle: 'Counting, sums & playful puzzles',
    icon: 'math',
    color: '#FF6B4A',
  },
  {
    id: 'logic',
    title: 'Logic & Memory',
    subtitle: 'Shapes, colors & smart review',
    icon: 'puzzle',
    color: '#8B42D1',
  },
];

/**
 * Zero Login Wall 3-Tap Onboarding -> routes to Verifiable Parental Consent (VPC)
 * BEFORE persisting any child record to SQLite/MMKV.
 */
export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const dyslexiaSpacing = useAppStore((s) => s.dyslexiaSpacing);
  const soundEnabled = useAppStore((s) => s.soundEnabled);
  const selectedWorldTheme = useAppStore((s) => s.selectedWorldTheme);
  const setSelectedWorldTheme = useAppStore((s) => s.setSelectedWorldTheme);
  const setPendingDraft = useAppStore((s) => s.setPendingDraft);
  const theme = getThemePalette(calmFocusMode);
  const worldSpec = getWorldTheme(selectedWorldTheme);

  const handlePickWorld = (id: WorldThemeId) => {
    setSelectedWorldTheme(id);
    if (!calmFocusMode && soundEnabled) {
      void speakPrompt(WORLD_THEMES[id].soundCue, {
        language: 'en',
        soundEnabled: true,
        gentlePacing: false,
      });
    }
  };

  const [ageYears, setAgeYears] = useState<number>(6);
  const [focus, setFocus] = useState<SuperpowerFocus>('math');
  const [avatar, setAvatar] = useState<ExplorerAvatarId>('lion');
  const [nickname, setNickname] = useState('');
  const [errorText, setErrorText] = useState<string | null>(null);

  const handleContinue = () => {
    try {
      setErrorText(null);
      setPendingDraft({
        nickname: nickname.trim() || 'Little Explorer',
        avatar,
        ageBand: ageYearsToBand(ageYears),
        ageYears,
        focus,
      });
      router.push('/parent/consent?from=onboarding');
    } catch {
      setErrorText('Could not start setup. Please tap Continue again.');
    }
  };

  return (
    <KeyboardAvoidingView
      style={{
        flex: 1,
        backgroundColor: calmFocusMode ? worldSpec.bgTintCalm : worldSpec.bgTint,
      }}
      behavior={process.env.EXPO_OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + spacing.md,
            paddingBottom: insets.bottom + spacing.xl,
          },
        ]}
      >
        {/* 3-Step Visual Indicator */}
        <View style={styles.stepsRow}>
          {['1 · Age', '2 · Focus', '3 · Buddy'].map((label) => (
            <View
              key={label}
              style={[
                styles.stepPill,
                { backgroundColor: theme.primarySoft, borderColor: theme.primaryLip },
              ]}
            >
              <Text style={[typography.caption, { color: theme.primaryTextOnLight }]}>
                {label}
              </Text>
            </View>
          ))}
        </View>

        {/* Header */}
        <View style={styles.headerRow}>
          <Text
            style={[
              typography.title,
              getDyslexiaTextStyle(dyslexiaSpacing, 32),
              { color: theme.text, flex: 1 },
            ]}
          >
            Let&apos;s build your adventure!
          </Text>
          <SpeakerButton
            compact
            text="Let's build your adventure! Pick your age, superpower focus, and explorer buddy."
          />
        </View>

        <JiggyMascot mood="happy" size="md" circular />

        {/* World Theme Selection (Cowboy vs Forest) */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.surface,
              borderColor: theme.borderSubtle,
              boxShadow: calmFocusMode ? undefined : clay.cardShadow,
            },
          ]}
        >
          <Text style={[typography.heading, { color: theme.text }]}>
            Choose Your World
          </Text>
          <View style={styles.worldRow}>
            {(['cowboy', 'forest'] as const).map((id) => {
              const spec = WORLD_THEMES[id];
              const selected = selectedWorldTheme === id;
              return (
                <Pressable
                  key={id}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  accessibilityLabel={`${spec.label}. ${spec.tagline}`}
                  onPress={() => handlePickWorld(id)}
                  style={[
                    styles.worldPick,
                    {
                      backgroundColor: selected ? spec.safeZoneBg : theme.canvasWarm,
                      borderColor: selected ? spec.safeZoneBorder : theme.borderSubtle,
                      borderBottomWidth: selected ? 5 : 2,
                    },
                  ]}
                >
                  <View style={[styles.worldIconBox, { backgroundColor: spec.heroBg }]}>
                    <AppIcon name={spec.accentIcon} size={24} color={spec.heroText} />
                  </View>
                  <Text
                    style={[
                      typography.labelMd,
                      { color: selected ? spec.safeZoneText : theme.text, textAlign: 'center' },
                    ]}
                  >
                    {spec.label}
                  </Text>
                  <Text
                    style={[
                      typography.caption,
                      { color: theme.textMuted, textAlign: 'center', fontSize: 11 },
                    ]}
                  >
                    {spec.propsLabel}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {errorText ? (
          <View style={[styles.errorBox, { backgroundColor: theme.playSoft, borderColor: theme.playLip }]}>
            <Text style={[typography.caption, { color: theme.playTextOnLight }]}>
              {errorText}
            </Text>
          </View>
        ) : null}

        {/* Step 1: Child's Age */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.surface,
              borderColor: theme.borderSubtle,
              boxShadow: calmFocusMode ? undefined : clay.cardShadow,
            },
          ]}
        >
          <Text style={[typography.heading, { color: theme.text }]}>
            1. Child&apos;s Age
          </Text>
          <View style={styles.ageGrid}>
            {AGE_PILLS.map((age) => {
              const selected = ageYears === age;
              return (
                <Pressable
                  key={age}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  accessibilityLabel={`Age ${age}`}
                  onPress={() => setAgeYears(age)}
                  style={[
                    styles.agePill,
                    {
                      backgroundColor: selected ? theme.primary : theme.canvasSky,
                      borderColor: selected ? theme.primaryLip : theme.borderSubtle,
                      borderBottomWidth: selected ? 5 : 3,
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontFamily: fonts.headline,
                      fontSize: 22,
                      color: theme.text,
                      fontVariant: ['tabular-nums'],
                    }}
                  >
                    {age}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Step 2: Superpower Focus */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.surface,
              borderColor: theme.borderSubtle,
              boxShadow: calmFocusMode ? undefined : clay.cardShadow,
            },
          ]}
        >
          <Text style={[typography.heading, { color: theme.text }]}>
            2. Superpower Focus
          </Text>
          <View style={{ gap: spacing.sm }}>
            {FOCUS_OPTIONS.map((item) => {
              const selected = focus === item.id;
              return (
                <Pressable
                  key={item.id}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  onPress={() => setFocus(item.id)}
                  style={[
                    styles.focusCard,
                    {
                      backgroundColor: selected ? theme.skySoft : theme.canvasWarm,
                      borderColor: selected ? theme.sky : theme.borderSubtle,
                      borderBottomWidth: selected ? 5 : 2,
                    },
                  ]}
                >
                  <View style={[styles.focusIcon, { backgroundColor: item.color }]}>
                    <AppIcon name={item.icon} size={24} color="#FFFFFF" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        typography.bodyBold,
                        getDyslexiaTextStyle(dyslexiaSpacing, 22),
                        { color: theme.text, fontSize: 16 },
                      ]}
                    >
                      {item.title}
                    </Text>
                    <Text style={[typography.caption, { color: theme.textMuted }]}>
                      {item.subtitle}
                    </Text>
                  </View>
                  {selected ? (
                    <AppIcon name="check" size={24} color={theme.skyTextOnLight} />
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Step 3: All 6 Explorer Buddies + Optional Local Nickname */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.surface,
              borderColor: theme.borderSubtle,
              boxShadow: calmFocusMode ? undefined : clay.cardShadow,
            },
          ]}
        >
          <Text style={[typography.heading, { color: theme.text }]}>
            3. Pick Explorer Buddy
          </Text>
          <View style={styles.avatarGrid}>
            {AVATAR_OPTIONS.map((item) => {
              const selected = avatar === item.id;
              return (
                <Pressable
                  key={item.id}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  accessibilityLabel={item.label}
                  onPress={() => setAvatar(item.id)}
                  style={[
                    styles.avatarPick,
                    {
                      backgroundColor: selected ? theme.primarySoft : theme.canvasWarm,
                      borderColor: selected ? theme.primaryLip : theme.borderSubtle,
                    },
                  ]}
                >
                  <AvatarBadge avatarId={item.id} size={48} showLabel />
                </Pressable>
              );
            })}
          </View>
          <TextInput
            value={nickname}
            onChangeText={setNickname}
            placeholder="Nickname (optional, local only)"
            placeholderTextColor={theme.textMuted}
            maxLength={18}
            accessibilityLabel="Optional local nickname"
            style={[
              styles.input,
              {
                backgroundColor: theme.canvasWarm,
                borderColor: theme.borderSubtle,
                color: theme.text,
              },
            ]}
          />
        </View>

        {/* Honest Local Guest Hook */}
        <View
          style={[
            styles.planCard,
            {
              backgroundColor: theme.magic,
              borderColor: theme.magicLip,
            },
          ]}
        >
          <View style={styles.planTitleRow}>
            <AppIcon name="sparkle" size={22} color={theme.primary} />
            <Text style={[typography.heading, { color: theme.magicText }]}>
              Your Custom Learning Plan
            </Text>
          </View>
          <Text
            style={[
              typography.bodyLg,
              getDyslexiaTextStyle(dyslexiaSpacing, 26),
              { color: theme.magicText },
            ]}
          >
            Short daily play sessions tailored for age {ageYears}!
          </Text>
          <Text style={[typography.caption, { color: theme.magicSoft }]}>
            100% offline guest mode · Zero account or login wall required
          </Text>
        </View>

        <ClayButton
          variant="success"
          size="lg"
          icon="shield"
          iconPosition="right"
          label="Next: Parent Privacy Choice"
          fullWidth
          onPress={handleContinue}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  stepsRow: {
    flexDirection: 'row',
    gap: spacing.xs + 2,
    justifyContent: 'center',
  },
  stepPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
    borderWidth: 1.5,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  errorBox: {
    borderRadius: radius.md,
    borderWidth: 1.5,
    padding: spacing.sm + 2,
  },
  card: {
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    borderWidth: 2,
    padding: spacing.md,
    gap: spacing.sm + 4,
  },
  worldRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  worldPick: {
    flex: 1,
    borderRadius: radius.lg,
    borderWidth: 2,
    padding: spacing.sm + 2,
    alignItems: 'center',
    gap: 4,
    minHeight: 116,
  },
  worldIconBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ageGrid: {
    flexDirection: 'row',
    gap: 6,
  },
  agePill: {
    flex: 1,
    minWidth: 0,
    minHeight: touchTarget.min,
    borderRadius: radius.md,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  focusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 4,
    padding: spacing.sm + 4,
    borderRadius: radius.md,
    borderWidth: 2,
  },
  focusIcon: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  avatarPick: {
    width: '31%',
    flexGrow: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 2.5,
  },
  input: {
    minHeight: touchTarget.min,
    borderRadius: radius.md,
    borderWidth: 2,
    paddingHorizontal: spacing.md,
    fontFamily: fonts.bodyBold,
    fontSize: 16,
  },
  planCard: {
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    borderWidth: 2,
    borderBottomWidth: 6,
    padding: spacing.lg,
    gap: spacing.xs + 2,
  },
  planTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
});
