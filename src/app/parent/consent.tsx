import { Host, Switch } from '@expo/ui';
import * as Crypto from 'expo-crypto';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/app-icon';
import { ClayButton } from '@/components/clay-button';
import { ParentalGate } from '@/components/parental-gate';
import { createChildProfile, deleteAllChildData } from '@/db/sqlite';
import { clearCachedEntitlement } from '@/services/purchases';
import { EPHEMERAL_CHILD_ID, useAppStore } from '@/store/useAppStore';
import { getThemePalette, radius, spacing, typography } from '@/theme/tokens';
import { openExternalUrlSafely } from '@/utils/externalLinks';

/**
 * DPDP Act S. 9 · Amended COPPA · GDPR-K Verifiable Parental Consent & Privacy screen.
 * - Wrapped in <ParentalGate /> so deep links cannot expose adult switches or external URLs.
 * - ALL optional checkboxes start OFF (no pre-checked boxes).
 * - Withdrawing saveLocalProgress halts SQLite & MMKV progress writes immediately.
 * - "Skip & Play Offline" explicitly keeps saveLocalProgress=false and uses ephemeral mode.
 */
export default function ParentalConsentScreen() {
  const insets = useSafeAreaInsets();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const isOnboarding = from === 'onboarding';

  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const consentFlags = useAppStore((s) => s.consentFlags);
  const setConsentFlags = useAppStore((s) => s.setConsentFlags);
  const pendingDraft = useAppStore((s) => s.pendingDraft);
  const activeChildId = useAppStore((s) => s.activeChildId);
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);
  const resetAllLocalSettings = useAppStore((s) => s.resetAllLocalSettings);
  const theme = getThemePalette(calmFocusMode);

  const [unlocked, setUnlocked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  const safeGoBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/map');
    }
  };

  if (!unlocked) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.canvasSky }}>
        <ParentalGate
          visible
          reason="Confirm you're an adult to manage privacy & consent"
          onCancel={safeGoBack}
          onSuccess={() => {
            setConsentFlags({ adultVerifiedLocal: true });
            setUnlocked(true);
          }}
        />
      </View>
    );
  }

  const finishWithChoice = async (saveProgress: boolean) => {
    if (saving) return;
    setSaving(true);
    setErrorText(null);
    try {
      setConsentFlags({
        saveLocalProgress: saveProgress,
        adultVerifiedLocal: true,
        vpcCompleted: true,
      });

      if (pendingDraft) {
        if (saveProgress) {
          const profile = await createChildProfile({
            id: Crypto.randomUUID(),
            nickname: pendingDraft.nickname,
            avatarId: pendingDraft.avatar,
            ageBand: pendingDraft.ageBand,
          });
          completeOnboarding({
            childId: profile.id,
            nickname: profile.nickname,
            avatar: profile.avatarId,
            ageBand: pendingDraft.ageBand,
            ageYears: pendingDraft.ageYears,
            focus: pendingDraft.focus,
            languageMode: pendingDraft.languageMode,
          });
        } else {
          completeOnboarding({
            childId: EPHEMERAL_CHILD_ID,
            nickname: 'Guest Explorer',
            avatar: pendingDraft.avatar,
            ageBand: pendingDraft.ageBand,
            ageYears: pendingDraft.ageYears,
            focus: pendingDraft.focus,
            languageMode: pendingDraft.languageMode,
          });
        }
        router.replace('/(tabs)/map');
        return;
      }

      if (!saveProgress && !activeChildId) {
        router.replace('/(tabs)/map');
        return;
      }

      safeGoBack();
    } catch {
      setErrorText('Could not save your preference on this device. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleSkipOffline = async () => {
    if (saving) return;
    setSaving(true);
    setErrorText(null);
    try {
      if (!isOnboarding && activeChildId && activeChildId !== EPHEMERAL_CHILD_ID) {
        await deleteAllChildData();
        await clearCachedEntitlement();
        resetAllLocalSettings();
      }
      setConsentFlags({
        saveLocalProgress: false,
        contextualUpdates: false,
        adultVerifiedLocal: true,
        vpcCompleted: true,
      });
      if (pendingDraft) {
        completeOnboarding({
          childId: EPHEMERAL_CHILD_ID,
          nickname: 'Guest Explorer',
          avatar: pendingDraft.avatar,
          ageBand: pendingDraft.ageBand,
          ageYears: pendingDraft.ageYears,
          focus: pendingDraft.focus,
          languageMode: pendingDraft.languageMode,
        });
      }
      router.replace('/(tabs)/map');
    } catch {
      setErrorText('Could not switch to offline guest mode right now.');
    } finally {
      setSaving(false);
    }
  };

  const handlePrivacyNotice = async () => {
    const res = await openExternalUrlSafely('https://jignyakids.com/privacy');
    if (!res.ok) {
      setErrorText(res.error ?? 'Could not open Privacy Notice.');
    }
  };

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
          style={{ width: 56 }}
        >
          <AppIcon name="back" size={24} color={theme.text} />
        </ClayButton>
        <Text style={[typography.title, { color: theme.text, flex: 1 }]}>
          Parent Consent &amp; Privacy
        </Text>
      </View>

      {/* Compliance Badges */}
      <View style={styles.badgesRow}>
        {['DPDP Act S. 9', 'Amended COPPA', 'GDPR-K'].map((badge) => (
          <View
            key={badge}
            style={[
              styles.badgePill,
              { backgroundColor: theme.surface, borderColor: theme.success },
            ]}
          >
            <Text style={[typography.caption, { color: theme.successSoftText }]}>
              {badge}
            </Text>
          </View>
        ))}
      </View>

      {/* Core Promise */}
      <View
        style={[
          styles.heroCard,
          { backgroundColor: theme.successSoft, borderColor: theme.success },
        ]}
      >
        <AppIcon name="verified" size={32} color={theme.successTextOnLight} />
        <Text style={[typography.heading, { color: theme.successSoftText }]}>
          Zero Tracking. Zero Targeted Ads.
        </Text>
        <Text style={[typography.body, { color: theme.successSoftText }]}>
          V1 runs 100% offline with no cloud account, no analytics SDK, and no AD_ID. You choose whether progress is saved on this device.
        </Text>
      </View>

      {/* Section 1: VPC Status */}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.surface, borderColor: theme.borderSubtle },
        ]}
      >
        <Text style={[typography.heading, { color: theme.text }]}>
          1. Adult Verified Locally
        </Text>
        <Text style={[typography.body, { color: theme.textMuted }]}>
          Zero child data leaves this device in V1. Cloud sync (future release) will remain off unless verified with Email OTP or DigiLocker VPC.
        </Text>
      </View>

      {/* Section 2: Unbundled Granular Permissions (unchecked by default) */}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.surface, borderColor: theme.borderSubtle },
        ]}
      >
        <Text style={[typography.heading, { color: theme.text }]}>
          2. Granular Permissions (Optional)
        </Text>

        <View style={styles.toggleRow}>
          <View style={{ flex: 1 }}>
            <Text style={[typography.bodyBold, { color: theme.text }]}>
              Save Learning Progress Locally
            </Text>
            <Text style={[typography.caption, { color: theme.textMuted }]}>
              Saves stars, siblings &amp; SM-2 review history on this device only (SQLite/MMKV). Turn off anytime to halt writes immediately.
            </Text>
          </View>
          <Host matchContents seedColor={theme.success}>
            <Switch
              value={consentFlags.saveLocalProgress}
              onValueChange={(v) => {
                setConsentFlags({ saveLocalProgress: v });
                setNotice(
                  v
                    ? 'On-device progress saving enabled (stays strictly local).'
                    : 'Progress saving paused — new lessons will not be written to SQLite.',
                );
              }}
            />
          </Host>
        </View>

        <View style={styles.toggleRow}>
          <View style={{ flex: 1 }}>
            <Text style={[typography.bodyBold, { color: theme.text }]}>
              On-Device Voice Practice (Mic)
            </Text>
            <Text style={[typography.caption, { color: theme.textMuted }]}>
              Disabled in V1 — RECORD_AUDIO permission stripped at build time.
            </Text>
          </View>
          <Host matchContents seedColor={theme.success}>
            <Switch value={false} disabled onValueChange={() => {}} />
          </Host>
        </View>

        <View style={styles.toggleRow}>
          <View style={{ flex: 1 }}>
            <Text style={[typography.bodyBold, { color: theme.text }]}>
              Contextual Family Updates
            </Text>
            <Text style={[typography.caption, { color: theme.textMuted }]}>
              Optional, unchecked by default · Zero third-party ad tracking.
            </Text>
          </View>
          <Host matchContents seedColor={theme.success}>
            <Switch
              value={consentFlags.contextualUpdates}
              onValueChange={(v) => setConsentFlags({ contextualUpdates: v })}
            />
          </Host>
        </View>
      </View>

      <ClayButton
        variant="success"
        size="lg"
        disabled={saving}
        label={saving ? 'Saving...' : 'Save Consent & Continue'}
        fullWidth
        onPress={() => void finishWithChoice(consentFlags.saveLocalProgress)}
      />

      <ClayButton
        variant="surface"
        disabled={saving}
        label="Skip & Play Offline (No Data Saved)"
        fullWidth
        onPress={() => void handleSkipOffline()}
      />

      <ClayButton
        variant="surface"
        size="sm"
        icon="link"
        label="Read Full Privacy Notice"
        onPress={() => void handlePrivacyNotice()}
      />

      {notice ? (
        <View style={[styles.notice, { backgroundColor: theme.successSoft, borderColor: theme.success }]}>
          <Text style={[typography.caption, { color: theme.successSoftText }]}>
            {notice}
          </Text>
        </View>
      ) : null}

      {errorText ? (
        <View style={[styles.notice, { backgroundColor: theme.playSoft, borderColor: theme.playLip }]}>
          <Text style={[typography.caption, { color: theme.playTextOnLight }]}>
            {errorText}
          </Text>
        </View>
      ) : null}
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
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs + 2,
  },
  badgePill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
    borderWidth: 1.5,
  },
  heroCard: {
    borderRadius: radius.xl,
    borderWidth: 2,
    padding: spacing.lg,
    gap: spacing.xs + 2,
  },
  card: {
    borderRadius: radius.lg,
    borderWidth: 1.5,
    padding: spacing.md,
    gap: spacing.md,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  notice: {
    borderRadius: radius.md,
    borderWidth: 1.5,
    padding: spacing.sm + 2,
  },
});
