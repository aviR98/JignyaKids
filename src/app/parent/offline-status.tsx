import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon, type AppIconName } from '@/components/app-icon';
import { ClayButton } from '@/components/clay-button';
import { OfflineModeBanner } from '@/components/gentle-system-banner';
import { ParentalGate } from '@/components/parental-gate';
import { BUDDY_ROSTER } from '@/constants/buddies';
import {
  BILINGUAL_DECK,
  LEVELED_STORIES,
  RHYME_RECITALS,
  TRACING_GLYPHS,
  VISUAL_LOGIC_PUZZLES,
  WORD_FLASHCARD_PUZZLES,
  WORD_PHONICS_SPECS,
} from '@/engine/puzzleGenerator';
import {
  LANGUAGE_META,
  detectVoiceAvailability,
  type SupportedLanguage,
} from '@/services/audio';
import { useAppStore } from '@/store/useAppStore';
import { getThemePalette, radius, spacing, touchTarget, typography } from '@/theme/tokens';

const CHECK_LANGS: readonly SupportedLanguage[] = ['en', 'kn', 'hi', 'ta', 'te', 'es'];

type BundledModule = {
  id: string;
  title: string;
  detail: string;
  icon: AppIconName;
};

const BUNDLED_MODULES: readonly BundledModule[] = [
  {
    id: 'math',
    title: 'Unified Math & Counting Engine',
    detail: 'Procedural sums, missing-addends & countable visuals',
    icon: 'math',
  },
  {
    id: 'phonics',
    title: 'English & Kannada Phonics',
    detail: `${WORD_PHONICS_SPECS.length} letter/akshara words + digraph deck`,
    icon: 'globe',
  },
  {
    id: 'stories',
    title: 'Leveled Short Stories',
    detail: `${LEVELED_STORIES.length} illustrated bilingual stories with quizzes`,
    icon: 'book',
  },
  {
    id: 'rhymes',
    title: 'Karaoke Rhyme Recitals',
    detail: `${RHYME_RECITALS.length} zero-permission Listen & Sing-Along rhymes`,
    icon: 'music',
  },
  {
    id: 'tracing',
    title: 'Skia Finger-Tracing Studio',
    detail: `${TRACING_GLYPHS.length} guided letter, number & shape paths`,
    icon: 'brush',
  },
  {
    id: 'logic',
    title: 'Visual Logic, Jigsaw & Flashcards',
    detail: `${VISUAL_LOGIC_PUZZLES.length} logic puzzles, 2×2–4×4 jigsaw, ${WORD_FLASHCARD_PUZZLES.length} spelling cards`,
    icon: 'puzzle',
  },
  {
    id: 'buddies',
    title: '10-Buddy 3D Wardrobe Assets',
    detail: `${BUDDY_ROSTER.length} bundled 3D clay companions + ${BILINGUAL_DECK.length} bilingual cards`,
    icon: 'pets',
  },
  {
    id: 'srs',
    title: 'SM-2 Engine & Printable PDFs',
    detail: 'Local SQLite / MMKV persistence + offline A4 generator',
    icon: 'pdf',
  },
];

type VoiceStatusRow = {
  lang: SupportedLanguage;
  available: boolean;
  fallbackToEnglish: boolean;
};

/**
 * Flow 10 (Stitch 25 Honest Variant): Bundled Offline Status & Regional TTS Voice Checker.
 * - Protected behind <ParentalGate />.
 * - Shows ONLY real bundled content and live Speech.getAvailableVoicesAsync() checks.
 * - Zero fake storage meters, zero fake download buttons, zero fake cloud sync claims.
 */
export default function OfflineStatusScreen() {
  const insets = useSafeAreaInsets();
  const { section } = useLocalSearchParams<{ section?: string }>();
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const setMissingVoiceLang = useAppStore((s) => s.setMissingVoiceLang);
  const theme = getThemePalette(calmFocusMode);

  const [unlocked, setUnlocked] = useState(false);
  const [checking, setChecking] = useState(false);
  const [voices, setVoices] = useState<VoiceStatusRow[]>([]);

  const safeGoBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/map');
  };

  const runVoiceCheck = useCallback(async () => {
    setChecking(true);
    try {
      const results: VoiceStatusRow[] = [];
      for (const lang of CHECK_LANGS) {
        const res = await detectVoiceAvailability(lang);
        results.push({
          lang,
          available: res.available,
          fallbackToEnglish: res.fallbackToEnglish,
        });
      }
      setVoices(results);
      const knRow = results.find((r) => r.lang === 'kn');
      if (knRow) {
        setMissingVoiceLang(knRow.fallbackToEnglish ? 'kn' : null);
      }
    } finally {
      setChecking(false);
    }
  }, [setMissingVoiceLang]);

  if (!unlocked) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.canvasSky }}>
        <ParentalGate
          visible
          reason="Confirm as a grown-up to view offline packs & voices"
          onCancel={safeGoBack}
          onSuccess={() => {
            setUnlocked(true);
            void runVoiceCheck();
          }}
        />
      </View>
    );
  }

  const voicesFirst = section === 'voices';

  const VoicesSection = (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
      <View style={styles.sectionHead}>
        <View style={{ flex: 1 }}>
          <Text style={[typography.heading, { color: theme.text }]}>
            Regional Offline TTS Voices
          </Text>
          <Text style={[typography.caption, { color: theme.textMuted }]}>
            Live check from your device&apos;s built-in Speech engine
          </Text>
        </View>
        <ClayButton
          variant="sky"
          size="sm"
          icon="refresh"
          disabled={checking}
          label={checking ? '...' : 'Recheck'}
          onPress={() => void runVoiceCheck()}
        />
      </View>

      {checking && voices.length === 0 ? (
        <View style={styles.loadingRow}>
          <ActivityIndicator color={theme.sky} />
          <Text style={[typography.caption, { color: theme.textMuted }]}>
            Checking installed offline voices...
          </Text>
        </View>
      ) : (
        <View style={{ gap: spacing.xs + 2 }}>
          {voices.map((row) => {
            const meta = LANGUAGE_META[row.lang];
            return (
              <View
                key={row.lang}
                style={[
                  styles.voiceRow,
                  {
                    backgroundColor: row.available ? theme.successSoft : theme.skySoft,
                    borderColor: row.available ? theme.success : theme.sky,
                  },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[typography.bodyBold, { color: theme.text }]}>
                    {meta.label} ({meta.nativeLabel})
                  </Text>
                  <Text style={[typography.caption, { color: theme.textMuted }]}>
                    {meta.bcp47} ·{' '}
                    {row.available
                      ? 'Ready offline'
                      : 'Not detected — falls back gently to English/visuals'}
                  </Text>
                </View>
                <AppIcon
                  name={row.available ? 'verified' : 'speaker'}
                  size={22}
                  color={row.available ? theme.successTextOnLight : theme.skyTextOnLight}
                />
              </View>
            );
          })}
        </View>
      )}

      <Text style={[typography.caption, { color: theme.textMuted }]}>
        To install missing voices: iOS Settings → Accessibility → Spoken Content → Voices; Android Settings → Accessibility → Text-to-Speech → Install voice data.
      </Text>
    </View>
  );

  const ModulesSection = (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
      <Text style={[typography.heading, { color: theme.text }]}>
        Bundled Offline Content
      </Text>
      <Text style={[typography.caption, { color: theme.textMuted }]}>
        Everything below ships inside the app binary — 100% Airplane Mode ready.
      </Text>

      <View style={{ gap: spacing.sm }}>
        {BUNDLED_MODULES.map((mod) => (
          <View
            key={mod.id}
            style={[
              styles.modRow,
              { backgroundColor: theme.canvasSky, borderColor: theme.borderSubtle },
            ]}
          >
            <View style={[styles.modIcon, { backgroundColor: theme.surface }]}>
              <AppIcon name={mod.icon} size={22} color={theme.skyTextOnLight} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[typography.bodyBold, { color: theme.text }]}>{mod.title}</Text>
              <Text style={[typography.caption, { color: theme.textMuted }]}>{mod.detail}</Text>
            </View>
            <AppIcon name="verified" size={20} color={theme.successTextOnLight} />
          </View>
        ))}
      </View>
    </View>
  );

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.canvasSky }}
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
          onPress={safeGoBack}
          contentStyle={styles.iconCap}
          style={{ width: touchTarget.min }}
        >
          <AppIcon name="back" size={24} color={theme.text} />
        </ClayButton>
        <View style={{ flex: 1 }}>
          <Text style={[typography.title, { color: theme.text }]}>Offline Status &amp; Voices</Text>
          <Text style={[typography.caption, { color: theme.textMuted }]}>
            Airplane Mode Ready · Zero Cloud Storage
          </Text>
        </View>
      </View>

      <OfflineModeBanner />

      {voicesFirst ? (
        <>
          {VoicesSection}
          {ModulesSection}
        </>
      ) : (
        <>
          {ModulesSection}
          {VoicesSection}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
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
  card: {
    borderRadius: radius.xl,
    borderWidth: 1.5,
    padding: spacing.md,
    gap: spacing.sm + 4,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  voiceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1.5,
    padding: spacing.sm + 2,
  },
  modRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    padding: spacing.sm + 2,
  },
  modIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
});
