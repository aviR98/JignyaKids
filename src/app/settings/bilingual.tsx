import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/app-icon';
import { ClayButton } from '@/components/clay-button';
import { ParentalGate } from '@/components/parental-gate';
import { STITCH_IMAGES } from '@/constants/stitch-images';
import { BILINGUAL_DECK } from '@/engine/puzzleGenerator';
import {
  LANGUAGE_META,
  speakBilingualPair,
  speakPrompt,
  stopSpeech,
  type SupportedLanguage,
} from '@/services/audio';
import { selectActiveProgress, useAppStore } from '@/store/useAppStore';
import { clay, getDyslexiaTextStyle, getThemePalette, radius, spacing, touchTarget, typography } from '@/theme/tokens';

const ALL_LANGS: SupportedLanguage[] = ['en', 'hi', 'kn', 'ta', 'te', 'es'];

/**
 * Bilingual Bridge (per-child language setting):
 * - English ('en') IS selectable so users are never locked out.
 * - 5-card interactive deck (Apple, Sun, Star, Water, Book).
 * - Split row & speaker buttons (zero nested interactive Pressables).
 * - Respects global soundEnabled & stops speech on exit.
 */
export default function BilingualBridgeScreen() {
  const insets = useSafeAreaInsets();
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const dyslexiaSpacing = useAppStore((s) => s.dyslexiaSpacing);
  const soundEnabled = useAppStore((s) => s.soundEnabled);
  const gentleVoicePacing = useAppStore((s) => s.gentleVoicePacing);
  const setBilingualLang = useAppStore((s) => s.setBilingualLang);
  const progress = useAppStore(selectActiveProgress);
  const theme = getThemePalette(calmFocusMode);

  const [unlocked, setUnlocked] = useState(false);
  const [cardIdx, setCardIdx] = useState(0);
  const selected = LANGUAGE_META[progress.bilingualLang] ?? LANGUAGE_META.hi;
  const card = BILINGUAL_DECK[cardIdx];
  const cardLang = card.words[progress.bilingualLang] ?? card.words.en;

  useEffect(() => {
    return () => {
      void stopSpeech();
    };
  }, []);

  if (!unlocked) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.canvasWarm }}>
        <ParentalGate
          visible
          reason="Confirm as a grown-up to change bilingual language"
          onCancel={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/map'))}
          onSuccess={() => setUnlocked(true)}
        />
      </View>
    );
  }

  const handleHearGreeting = (lang: SupportedLanguage) => {
    void speakPrompt(LANGUAGE_META[lang].greeting, {
      language: lang,
      gentlePacing: gentleVoicePacing || calmFocusMode,
      soundEnabled,
    });
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.canvasWarm }}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + spacing.md,
          paddingBottom: insets.bottom + spacing.xl,
        },
      ]}
    >
      <View style={styles.header}>
        <ClayButton
          variant="surface"
          size="sm"
          accessibilityLabel="Back"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/map'))}
          contentStyle={styles.iconCap}
          style={{ width: 56 }}
        >
          <AppIcon name="back" size={24} color={theme.text} />
        </ClayButton>
        <Text
          style={[
            typography.title,
            getDyslexiaTextStyle(dyslexiaSpacing, 32),
            { color: theme.text, flex: 1 },
          ]}
        >
          Learn in Two Languages!
        </Text>
      </View>

      {/* Jiggy Headphones Banner */}
      <View
        style={[
          styles.heroCard,
          { backgroundColor: theme.skySoft, borderColor: theme.sky },
        ]}
      >
        <Image
          source={STITCH_IMAGES.jiggyHeadphones}
          style={[styles.heroImg, { borderColor: theme.surface }]}
          contentFit="cover"
        />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={[typography.display, { color: theme.skySoftText, fontSize: 26 }]}>
            Hello!
          </Text>
          <Text style={[typography.heading, { color: theme.skyTextOnLight }]}>
            {selected.greeting}
          </Text>
          <Text style={[typography.caption, { color: theme.skySoftText }]}>
            {progress.bilingualLang === 'en'
              ? 'Active: English Only'
              : `Active: English + ${selected.label}`}
          </Text>
        </View>
      </View>

      {/* Interactive Flashcard Deck */}
      <View
        style={[
          styles.flashcard,
          {
            backgroundColor: theme.surface,
            borderColor: theme.magic,
            boxShadow: calmFocusMode ? undefined : clay.cardShadow,
          },
        ]}
      >
        <Text style={[typography.caption, { color: theme.magic }]}>
          FLASHCARD {cardIdx + 1} OF {BILINGUAL_DECK.length}
        </Text>
        {card.useApplePhoto ? (
          <Image source={STITCH_IMAGES.apple3d} style={styles.appleImg} contentFit="cover" />
        ) : (
          <View style={[styles.iconTile, { backgroundColor: card.tint }]}>
            <AppIcon name={card.icon} size={64} color={card.accent} />
          </View>
        )}
        <Text
          style={[
            typography.display,
            getDyslexiaTextStyle(dyslexiaSpacing, 38),
            { color: theme.text },
          ]}
        >
          {card.english}
        </Text>
        <Text style={[typography.title, { color: theme.magic }]}>
          {cardLang.word} ({cardLang.phonetic})
        </Text>

        <View style={styles.deckControls}>
          <ClayButton
            variant="surface"
            size="sm"
            accessibilityLabel="Previous card"
            onPress={() => {
              void stopSpeech();
              setCardIdx((i) => (i - 1 + BILINGUAL_DECK.length) % BILINGUAL_DECK.length);
            }}
            contentStyle={styles.iconCap}
            style={{ width: 56 }}
          >
            <AppIcon name="back" size={22} color={theme.text} />
          </ClayButton>

          <ClayButton
            variant="magic"
            icon={soundEnabled ? 'speaker' : 'mute'}
            label={
              !soundEnabled
                ? 'Sound Muted'
                : progress.bilingualLang === 'en'
                  ? 'Speak Word'
                  : 'Speak Both'
            }
            disabled={!soundEnabled}
            onPress={() =>
              void speakBilingualPair(
                card.english,
                cardLang.word,
                progress.bilingualLang,
                {
                  gentlePacing: gentleVoicePacing || calmFocusMode,
                  soundEnabled,
                },
              )
            }
            style={{ flex: 1 }}
          />

          <ClayButton
            variant="surface"
            size="sm"
            accessibilityLabel="Next card"
            onPress={() => {
              void stopSpeech();
              setCardIdx((i) => (i + 1) % BILINGUAL_DECK.length);
            }}
            contentStyle={styles.iconCap}
            style={{ width: 56 }}
          >
            <AppIcon name="chevronRight" size={22} color={theme.text} />
          </ClayButton>
        </View>
      </View>

      {/* Language Selector (split controls — no nested Pressables!) */}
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
          Home Language Bridge
        </Text>
        <View style={{ gap: spacing.sm }}>
          {ALL_LANGS.map((lang) => {
            const meta = LANGUAGE_META[lang];
            const active = progress.bilingualLang === lang;
            return (
              <View
                key={lang}
                style={[
                  styles.langRow,
                  {
                    backgroundColor: active ? theme.primarySoft : theme.canvasWarm,
                    borderColor: active ? theme.primaryLip : theme.borderSubtle,
                  },
                ]}
              >
                <Pressable
                  accessibilityRole="radio"
                  accessibilityState={{ checked: active }}
                  accessibilityLabel={`Select ${meta.label}`}
                  onPress={() => {
                    void stopSpeech();
                    setBilingualLang(lang);
                  }}
                  style={styles.langLabelHit}
                >
                  <Text style={[typography.bodyBold, { color: theme.text, fontSize: 16 }]}>
                    {meta.label} ({meta.nativeLabel})
                  </Text>
                  <Text style={[typography.caption, { color: theme.textMuted }]}>
                    {meta.greeting} · {meta.appleWord} ({meta.applePhonetic})
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Hear ${meta.label} greeting`}
                  hitSlop={8}
                  disabled={!soundEnabled}
                  onPress={() => handleHearGreeting(lang)}
                  style={[
                    styles.speakerMini,
                    { backgroundColor: soundEnabled ? theme.sky : theme.disabledSurface },
                  ]}
                >
                  <AppIcon
                    name={soundEnabled ? 'speaker' : 'mute'}
                    size={20}
                    color={soundEnabled ? theme.skyText : theme.disabledText}
                  />
                </Pressable>
              </View>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.lg,
    gap: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconCap: {
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: radius.xl,
    borderWidth: 2,
    padding: spacing.md,
  },
  heroImg: {
    width: 96,
    height: 96,
    borderRadius: radius.lg,
    borderWidth: 3,
  },
  card: {
    borderRadius: radius.xl,
    borderWidth: 2,
    padding: spacing.md,
    gap: spacing.sm + 2,
  },
  langRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm + 4,
    borderRadius: radius.md,
    borderWidth: 2,
  },
  langLabelHit: {
    flex: 1,
    minHeight: touchTarget.min,
    justifyContent: 'center',
  },
  speakerMini: {
    width: touchTarget.min,
    height: touchTarget.min,
    borderRadius: touchTarget.min / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flashcard: {
    borderRadius: radius.xl,
    borderWidth: 3,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.sm,
  },
  appleImg: {
    width: 124,
    height: 124,
    borderRadius: radius.lg,
  },
  iconTile: {
    width: 124,
    height: 124,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deckControls: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
});
