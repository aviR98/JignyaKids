import { Host, Switch } from '@expo/ui';
import { router, useFocusEffect } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/app-icon';
import { ClayButton } from '@/components/clay-button';
import { ParentalGate } from '@/components/parental-gate';
import {
  WeeklyCertificate,
  type WeeklyCertificateHandle,
} from '@/components/weekly-certificate';
import { getMasteryRecords } from '@/db/sqlite';
import type { MasteryRecord } from '@/engine/srsEngine';
import {
  EPHEMERAL_CHILD_ID,
  selectActiveProgress,
  useAppStore,
} from '@/store/useAppStore';
import { getThemePalette, radius, spacing, typography } from '@/theme/tokens';
import { openExternalUrlSafely } from '@/utils/externalLinks';
import {
  deleteTempFileBestEffort,
  generateAndShareWorksheetPdf,
} from '@/utils/pdfWorksheet';

/**
 * Mount-level ParentalGate protects deep links to Weekly Share & Printable PDF Hub.
 * Zero fabricated certificate counts, honest PII-Safe toggle label, temp file cleanup.
 */
export default function WeeklyShareHubScreen() {
  const insets = useSafeAreaInsets();
  const certRef = useRef<WeeklyCertificateHandle | null>(null);

  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const piiSafeShare = useAppStore((s) => s.piiSafeShare);
  const setPiiSafeShare = useAppStore((s) => s.setPiiSafeShare);
  const activeChildId = useAppStore((s) => s.activeChildId);
  const activeChildNickname = useAppStore((s) => s.activeChildNickname);
  const activeChildAgeBand = useAppStore((s) => s.activeChildAgeBand);
  const saveLocalProgress = useAppStore((s) => s.consentFlags.saveLocalProgress);
  const progress = useAppStore(selectActiveProgress);
  const theme = getThemePalette(calmFocusMode);

  const [unlocked, setUnlocked] = useState(false);
  const [records, setRecords] = useState<MasteryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  const safeGoBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/map');
  };

  useFocusEffect(
    useCallback(() => {
      if (!unlocked) return;
      let alive = true;
      (async () => {
        setLoading(true);
        setErrorText(null);
        try {
          if (
            saveLocalProgress &&
            activeChildId &&
            activeChildId !== EPHEMERAL_CHILD_ID
          ) {
            const rows = await getMasteryRecords(activeChildId);
            if (alive) setRecords(rows);
          } else if (alive) {
            setRecords([]);
          }
        } catch {
          if (alive) setErrorText('Could not load mastery records from local storage.');
        } finally {
          if (alive) setLoading(false);
        }
      })();
      return () => {
        alive = false;
      };
    }, [unlocked, activeChildId, saveLocalProgress]),
  );

  if (!unlocked) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.canvasWarm }}>
        <ParentalGate
          visible
          reason="Confirm as a grown-up to view & export reports"
          onCancel={safeGoBack}
          onSuccess={() => setUnlocked(true)}
        />
      </View>
    );
  }

  const phonicsCount = records.filter(
    (r) => r.domain === 'phonics' || r.domain === 'tracing',
  ).length;
  const mathCount = records.filter(
    (r) => r.domain === 'addition' || r.domain === 'counting',
  ).length;

  const displayPhonics = Math.max(phonicsCount, progress.sessionPhonicsSounds);
  const displayMath = Math.max(mathCount, progress.sessionMathFacts);

  const handleShareCertificate = async () => {
    if (busy) return;
    setBusy(true);
    setErrorText(null);
    setStatus(null);
    let capturedUri: string | null = null;
    try {
      const canShare = await Sharing.isAvailableAsync();
      if (canShare && certRef.current?.capture) {
        const uri = await certRef.current.capture();
        capturedUri = uri;
        await Sharing.shareAsync(uri, {
          mimeType: 'image/png',
          dialogTitle: 'Share JignyaKids Weekly Certificate',
        });
        setStatus('Certificate ready to share!');
        return;
      }
      const nameLabel = piiSafeShare ? 'Little Explorer' : activeChildNickname;
      const msg = `${nameLabel}'s JignyaKids Milestone: ${displayPhonics} phonics skills & ${displayMath} math facts practiced through play!`;
      const res = await openExternalUrlSafely(
        `https://wa.me/?text=${encodeURIComponent(msg)}`,
      );
      if (!res.ok) setErrorText(res.error ?? 'Could not open WhatsApp.');
    } catch {
      setErrorText('Unable to capture or share the certificate right now.');
    } finally {
      if (capturedUri) deleteTempFileBestEffort(capturedUri);
      setBusy(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (busy) return;
    setBusy(true);
    setErrorText(null);
    setStatus('Generating 1-page printable worksheet...');
    try {
      const res = await generateAndShareWorksheetPdf({
        nickname: piiSafeShare ? 'Little Explorer' : activeChildNickname,
        ageBand: activeChildAgeBand,
        records,
      });
      if (res.printedWeb) {
        setStatus('Opened your browser print dialog!');
      } else if (res.shared) {
        setStatus('PDF worksheet generated and ready to print!');
      } else {
        setStatus('PDF created locally, but sharing is unavailable on this device.');
      }
    } catch {
      setStatus(null);
      setErrorText('Unable to generate the printable PDF right now.');
    } finally {
      setBusy(false);
    }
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
          onPress={safeGoBack}
          contentStyle={styles.iconCap}
          style={{ width: 56 }}
        >
          <AppIcon name="back" size={24} color={theme.text} />
        </ClayButton>
        <Text style={[typography.title, { color: theme.text, flex: 1 }]}>
          Weekly Share &amp; Printables
        </Text>
      </View>

      {loading ? (
        <View style={styles.centerRow}>
          <ActivityIndicator color={theme.sky} />
          <Text style={[typography.caption, { color: theme.textMuted }]}>
            Loading real progress...
          </Text>
        </View>
      ) : null}

      {status ? (
        <View style={[styles.statusBox, { backgroundColor: theme.skySoft, borderColor: theme.sky }]}>
          <Text style={[typography.caption, { color: theme.skySoftText }]}>{status}</Text>
        </View>
      ) : null}

      {errorText ? (
        <View style={[styles.statusBox, { backgroundColor: theme.playSoft, borderColor: theme.playLip }]}>
          <Text style={[typography.caption, { color: theme.playTextOnLight }]}>
            {errorText}
          </Text>
        </View>
      ) : null}

      <WeeklyCertificate
        cardRef={certRef}
        nickname={activeChildNickname}
        hideName={piiSafeShare}
        phonicsWords={displayPhonics}
        mathFacts={displayMath}
        streakDays={progress.streakDays}
      />

      <View
        style={[
          styles.toggleCard,
          { backgroundColor: theme.surface, borderColor: theme.borderSubtle },
        ]}
      >
        <View style={{ flex: 1 }}>
          <Text style={[typography.bodyBold, { color: theme.text }]}>
            Hide child&apos;s name on share card (PII-Safe)
          </Text>
          <Text style={[typography.caption, { color: theme.textMuted }]}>
            Recommended for WhatsApp &amp; family groups
          </Text>
        </View>
        <Host matchContents seedColor={theme.success}>
          <Switch value={piiSafeShare} onValueChange={setPiiSafeShare} />
        </Host>
      </View>

      <ClayButton
        variant="success"
        size="lg"
        icon="share"
        disabled={busy}
        label={busy ? 'Preparing...' : 'Share Certificate Image'}
        fullWidth
        onPress={() => void handleShareCertificate()}
      />

      {/* Printable Worksheet PDF Card */}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.surface, borderColor: theme.primaryLip },
        ]}
      >
        <View style={styles.cardTitle}>
          <AppIcon name="pdf" size={22} color={theme.primaryTextOnLight} />
          <Text style={[typography.heading, { color: theme.text, flex: 1 }]}>
            Custom 1-Page Printable Worksheet (PDF)
          </Text>
        </View>
        <Text style={[typography.body, { color: theme.textMuted }]}>
          {records.length > 0
            ? `Tailored offline from ${Math.min(5, records.length)} practiced skill${records.length === 1 ? '' : 's'}.`
            : 'Includes a starter tracing & shape warm-up page until your explorer completes a round.'}
        </Text>
        <ClayButton
          variant="primary"
          size="lg"
          icon="download"
          disabled={busy}
          label={busy ? 'Generating...' : 'Download & Print PDF'}
          fullWidth
          onPress={() => void handleDownloadPdf()}
        />
      </View>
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
  centerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  statusBox: {
    borderRadius: radius.md,
    borderWidth: 1.5,
    padding: spacing.sm + 2,
  },
  toggleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    padding: spacing.md,
  },
  card: {
    borderRadius: radius.xl,
    borderWidth: 2,
    padding: spacing.lg,
    gap: spacing.sm + 2,
  },
  cardTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
});
