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
import type { WorldThemeId } from '@/engine/worldTrail';
import { speakPrompt } from '@/services/audio';
import {
  useAppStore,
  type AgeBand,
  type ExplorerAvatarId,
  type LanguageMode,
  type SuperpowerFocus,
} from '@/store/useAppStore';
import {
  clay,
  fonts,
  getDyslexiaTextStyle,
  getThemePalette,
  radius,
  spacing,
  touchTarget,
  typography,
  type ThemePalette,
} from '@/theme/tokens';
import { WORLD_THEMES, getWorldTheme } from '@/theme/worldThemes';

const AGE_BAND_PILLS: readonly {
  id: string;
  label: string;
  ageYears: number;
  ageBand: AgeBand;
}[] = [
  { id: '2.5-3', label: '2.5 – 3 yrs', ageYears: 3, ageBand: '2.5-4' },
  { id: '4-5', label: '4 – 5 yrs', ageYears: 5, ageBand: '4-6' },
  { id: '6-7', label: '6 – 7 yrs', ageYears: 7, ageBand: '6-9' },
  { id: '8-9', label: '8 – 9 yrs', ageYears: 9, ageBand: '6-9' },
];

const LANGUAGE_MODES: readonly { id: LanguageMode; label: string; sub: string }[] = [
  { id: 'en', label: 'English', sub: 'English only' },
  { id: 'kn', label: 'ಕನ್ನಡ', sub: 'Kannada' },
  { id: 'bilingual', label: 'Bilingual', sub: 'EN + ಕನ್ನಡ' },
];

const FOCUS_OPTIONS: readonly {
  id: SuperpowerFocus;
  title: string;
  subtitle: string;
  icon: AppIconName;
  getColor: (theme: ThemePalette) => string;
}[] = [
  {
    id: 'reading',
    title: 'Reading & Phonics',
    subtitle: 'SH/CH sounds, tracing & stories',
    icon: 'book',
    getColor: (t) => t.sky,
  },
  {
    id: 'math',
    title: 'Speedy Math',
    subtitle: 'Counting, sums & playful puzzles',
    icon: 'math',
    getColor: (t) => t.play,
  },
  {
    id: 'logic',
    title: 'Logic & Memory',
    subtitle: 'Shapes, colors & smart review',
    icon: 'puzzle',
    getColor: (t) => t.magic,
  },
];

/**
 * Zero Login Wall Onboarding -> routes to Verifiable Parental Consent (VPC)
 * BEFORE persisting any child record to SQLite/MMKV.
 * Features: Offline/Zero-Cloud trust badge, English/Kannada/Bilingual picker,
 * wrapped 2x2 age-band pills (2.5-9), all 10 3D claymorphic buddies.
 */
export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const dyslexiaSpacing = useAppStore((s) => s.dyslexiaSpacing);
  const soundEnabled = useAppStore((s) => s.soundEnabled);
  const languageMode = useAppStore((s) => s.languageMode);
  const setLanguageMode = useAppStore((s) => s.setLanguageMode);
  const selectedWorldTheme = useAppStore((s) => s.selectedWorldTheme);
  const setSelectedWorldTheme = useAppStore((s) => s.setSelectedWorldTheme);
  const setPendingDraft = useAppStore((s) => s.setPendingDraft);
  const theme = getThemePalette(calmFocusMode);
  const worldSpec = getWorldTheme(selectedWorldTheme);

  const [selectedBandId, setSelectedBandId] = useState<string>('4-5');
  const [focus, setFocus] = useState<SuperpowerFocus>('math');
  const [avatar, setAvatar] = useState<ExplorerAvatarId>('jiggy');
  const [nickname, setNickname] = useState('');
  const [errorText, setErrorText] = useState<string | null>(null);

  const activeAgeSpec =
    AGE_BAND_PILLS.find((b) => b.id === selectedBandId) ?? AGE_BAND_PILLS[1];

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

  const handleContinue = () => {
    try {
      setErrorText(null);
      setPendingDraft({
        nickname: nickname.trim() || 'Little Explorer',
        avatar,
        ageBand: activeAgeSpec.ageBand,
        ageYears: activeAgeSpec.ageYears,
        focus,
        languageMode,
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
        {/* Top Offline / Zero-Cloud Trust Badge (honest, zero trial bait) */}
        <View
          testID="trust-badge-offline"
          style={[
            styles.trustBadge,
            { backgroundColor: theme.successSoft, borderColor: theme.success },
          ]}
        >
          <AppIcon name="shield" size={18} color={theme.successTextOnLight} />
          <Text style={[typography.labelMd, { color: theme.successSoftText }]}>
            100% Offline • Zero Cloud • Zero Ads
          </Text>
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
            text="Let's build your adventure! Pick your language, age, superpower focus, and explorer buddy."
          />
        </View>

        <JiggyMascot mood="happy" size="md" circular />

        {errorText ? (
          <View
            style={[
              styles.errorBox,
              { backgroundColor: theme.playSoft, borderColor: theme.playLip },
            ]}
          >
            <Text style={[typography.caption, { color: theme.playTextOnLight }]}>
              {errorText}
            </Text>
          </View>
        ) : null}

        {/* Language Selector: English | ಕನ್ನಡ | Bilingual */}
        <View
          testID="trust-badge-offline"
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
            Language
          </Text>
          <View style={styles.langRow}>
            {LANGUAGE_MODES.map((opt) => {
              const selected = languageMode === opt.id;
              return (
                <Pressable
                  key={opt.id}
                  testID={opt.id === 'bilingual' ? 'lang-pill-bi' : `lang-pill-${opt.id}`}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  accessibilityLabel={`${opt.label}, ${opt.sub}`}
                  onPress={() => setLanguageMode(opt.id)}
                  style={[
                    styles.langPill,
                    {
                      backgroundColor: selected ? theme.primary : theme.canvasSky,
                      borderColor: selected ? theme.primaryLip : theme.borderSubtle,
                      borderBottomWidth: selected ? 5 : 3,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typography.labelMd,
                      { color: selected ? theme.primaryText : theme.text, textAlign: 'center' },
                    ]}
                  >
                    {opt.label}
                  </Text>
                  <Text
                    style={[
                      typography.caption,
                      { color: selected ? theme.primaryText : theme.textMuted, textAlign: 'center' },
                    ]}
                  >
                    {opt.sub}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Step 1: Wrapped 4-Pill Age-Band Grid (2.5–9) */}
        <View
          testID="trust-badge-offline"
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
            {AGE_BAND_PILLS.map((band) => {
              const selected = selectedBandId === band.id;
              return (
                <Pressable
                  key={band.id}
                  testID={`age-band-${band.id}`}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  accessibilityLabel={`Age ${band.label}`}
                  onPress={() => setSelectedBandId(band.id)}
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
                      fontSize: 19,
                      color: theme.text,
                      fontVariant: ['tabular-nums'],
                    }}
                  >
                    {band.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* World Theme Selection (Cowboy vs Forest) */}
        <View
          testID="trust-badge-offline"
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
                      { color: theme.textMuted, textAlign: 'center' },
                    ]}
                  >
                    {spec.propsLabel}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Step 2: Superpower Focus */}
        <View
          testID="trust-badge-offline"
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
                  <View style={[styles.focusIcon, { backgroundColor: item.getColor(theme) }]}>
                    <AppIcon name={item.icon} size={24} color={theme.onAccent} />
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

        {/* Step 3: All 10 3D Claymorphic Explorer Buddies */}
        <View
          testID="trust-badge-offline"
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
                  accessibilityLabel={`${item.label}, ${item.trait}`}
                  onPress={() => setAvatar(item.id)}
                  style={[
                    styles.avatarPick,
                    {
                      backgroundColor: selected ? theme.primarySoft : theme.canvasWarm,
                      borderColor: selected ? theme.primaryLip : theme.borderSubtle,
                    },
                  ]}
                >
                  <AvatarBadge avatarId={item.id} size={52} showLabel />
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

        {/* Honest Local Guest Plan Summary */}
        <View
          testID="trust-badge-offline"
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
            Short daily play tailored for {activeAgeSpec.label}
            {languageMode === 'bilingual'
              ? ' in English & ಕನ್ನಡ!'
              : languageMode === 'kn'
                ? ' in ಕನ್ನಡ!'
                : ' in English!'}
          </Text>
          <Text style={[typography.caption, { color: theme.magicSoft }]}>
            100% offline guest mode · Zero account or login wall required
          </Text>
        </View>

        <ClayButton
          testID="onboarding-continue-btn"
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
  trustBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 2,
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
  langRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  langPill: {
    flex: 1,
    minHeight: touchTarget.min,
    borderRadius: radius.md,
    borderWidth: 2,
    paddingVertical: spacing.xs + 2,
    paddingHorizontal: spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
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
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ageGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  agePill: {
    width: '47%',
    flexGrow: 1,
    minHeight: touchTarget.min,
    borderRadius: radius.md,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  focusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 4,
    padding: spacing.sm + 4,
    minHeight: touchTarget.comfortable,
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
    width: '30%',
    flexGrow: 1,
    minHeight: 88,
    alignItems: 'center',
    justifyContent: 'center',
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
