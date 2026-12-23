import { Host, Slider } from '@expo/ui';
import Constants from 'expo-constants';
import { File, Paths } from 'expo-file-system';
import { router, useFocusEffect } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  AppState,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { PurchasesPackage } from 'react-native-purchases';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getCharacterConfig } from '@/characters/characterConfig';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { ClayButton } from '@/components/clay-button';
import { ParentalGate } from '@/components/parental-gate';
import { REAL_FRIEND_UNLOCK_STARS } from '@/components/RealFriendReveal';
import {
  deleteAllChildData,
  deleteChildProfile,
  exportChildDataBundle,
  getMasteryRecords,
  listChildProfiles,
} from '@/db/sqlite';
import {
  computeDomainMasteryPercent,
  computeMasteryPercent,
  selectMissedSkillsForWorksheet,
  type MasteryRecord,
} from '@/engine/srsEngine';
import { getKidsAdStatus } from '@/services/ads';
import {
  clearCachedEntitlement,
  getFamilyPassOfferings,
  hasFamilyPassEntitlement,
  hasPurchaseStoreKeys,
  purchaseFamilyPassPackage,
  restoreFamilyPass,
} from '@/services/purchases';
import {
  EPHEMERAL_CHILD_ID,
  selectActiveProgress,
  useAppStore,
} from '@/store/useAppStore';
import {
  clay,
  getDyslexiaTextStyle,
  getThemePalette,
  radius,
  spacing,
  touchTarget,
  typography,
} from '@/theme/tokens';
import { openExternalUrlSafely } from '@/utils/externalLinks';
import { deleteTempFileBestEffort } from '@/utils/pdfWorksheet';

/**
 * Calm SaaS Parent Dashboard:
 * - Mount-level ParentalGate + AppState background re-lock
 * - 100% REAL SQLite analytics (zero fabricated KPIs or bars!)
 * - Real Export Progress (JSON), Per-Child Delete, Full Erase (clears SecureStore + MMKV)
 * - Honest RevenueCat offerings / purchase flow (never displays fake prices when keys absent)
 * - Theme-token aware for Calm Focus Mode & dyslexia spacing
 */
export default function ParentDashboardScreen() {
  const insets = useSafeAreaInsets();
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const dyslexiaSpacing = useAppStore((s) => s.dyslexiaSpacing);
  const bedtimeLimitMinutes = useAppStore((s) => s.bedtimeLimitMinutes);
  const setBedtimeLimitMinutes = useAppStore((s) => s.setBedtimeLimitMinutes);
  const resetSessionTimer = useAppStore((s) => s.resetSessionTimer);
  const activeChildId = useAppStore((s) => s.activeChildId);
  const activeChildNickname = useAppStore((s) => s.activeChildNickname);
  const saveLocalProgress = useAppStore((s) => s.consentFlags.saveLocalProgress);
  const progress = useAppStore(selectActiveProgress);
  const deleteChildProgress = useAppStore((s) => s.deleteChildProgress);
  const setActiveProfile = useAppStore((s) => s.setActiveProfile);
  const resetAllLocalSettings = useAppStore((s) => s.resetAllLocalSettings);
  const theme = getThemePalette(calmFocusMode);

  const [unlocked, setUnlocked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [records, setRecords] = useState<MasteryRecord[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<'annual' | 'monthly'>('annual');
  const [offerings, setOfferings] = useState<{
    annual: PurchasesPackage | null;
    monthly: PurchasesPackage | null;
  }>({ annual: null, monthly: null });
  const [familyPass, setFamilyPass] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const sliderTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const adStatus = getKidsAdStatus();
  const appStoreTarget = String(Constants.expoConfig?.extra?.appStoreTarget ?? 'STANDARD');
  const storeKeysPresent = hasPurchaseStoreKeys();

  const safeGoBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/map');
  };

  // Re-lock dashboard whenever the app goes to background so handed-back devices stay safe.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') {
        setUnlocked(false);
      }
    });
    return () => {
      sub.remove();
      if (sliderTimerRef.current) clearTimeout(sliderTimerRef.current);
    };
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    setErrorText(null);
    try {
      if (
        saveLocalProgress &&
        activeChildId &&
        activeChildId !== EPHEMERAL_CHILD_ID
      ) {
        setRecords(await getMasteryRecords(activeChildId));
      } else {
        setRecords([]);
      }
      setFamilyPass(await hasFamilyPassEntitlement());
      if (storeKeysPresent) {
        setOfferings(await getFamilyPassOfferings());
      }
    } catch {
      setErrorText('Could not load local learning stats right now.');
    } finally {
      setLoading(false);
    }
  }, [activeChildId, saveLocalProgress, storeKeysPresent]);

  useFocusEffect(
    useCallback(() => {
      if (unlocked) void refresh();
    }, [unlocked, refresh]),
  );

  if (!unlocked) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.canvasSky }}>
        <ParentalGate
          visible
          reason="Solve to enter Parent Dashboard"
          onCancel={safeGoBack}
          onSuccess={() => setUnlocked(true)}
        />
      </View>
    );
  }

  const masteryPct = computeMasteryPercent(records);
  const tricky = selectMissedSkillsForWorksheet(records, 3).filter(
    (r) => r.lapses > 0 || (r.lastQuality !== null && r.lastQuality < 4),
  );
  const phonicsPct = computeDomainMasteryPercent(records, [
    'phonics',
    'tracing',
    'spelling',
    'flashcard',
  ]);
  const mathPct = computeDomainMasteryPercent(records, ['addition', 'counting']);
  const logicPct = computeDomainMasteryPercent(records, [
    'colors',
    'shapes',
    'patterns',
    'visual-logic',
    'jigsaw',
  ]);
  const compassionDone = progress.compassionCompleted ?? [];
  const totalCareMoments = Object.values(progress.careMomentsByCharacter ?? {}).reduce(
    (sum, n) => sum + (n ?? 0),
    0,
  );
  const unlockedRealFriends = Object.entries(progress.starsByCharacter ?? {}).filter(
    ([, stars]) => (stars ?? 0) >= REAL_FRIEND_UNLOCK_STARS,
  );

  const handleSliderChange = (value: number) => {
    setBedtimeLimitMinutes(value);
    if (sliderTimerRef.current) clearTimeout(sliderTimerRef.current);
    sliderTimerRef.current = setTimeout(() => {
      resetSessionTimer();
    }, 600);
  };

  const handleExportJson = async () => {
    if (busy) return;
    setBusy(true);
    setErrorText(null);
    setNotice(null);
    let tempUri: string | null = null;
    try {
      const payload =
        saveLocalProgress && activeChildId && activeChildId !== EPHEMERAL_CHILD_ID
          ? await exportChildDataBundle(activeChildId)
          : {
              exportedAt: new Date().toISOString(),
              schemaVersion: 1,
              mode: 'local-guest-no-sqlite',
              progress,
            };
      const json = JSON.stringify(payload, null, 2);

      if (process.env.EXPO_OS === 'web') {
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'jignyakids-progress.json';
        a.click();
        URL.revokeObjectURL(url);
        setNotice('Progress exported as jignyakids-progress.json!');
        return;
      }

      const file = new File(Paths.cache, `jignyakids-export-${Date.now()}.json`);
      file.write(json);
      tempUri = file.uri;
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(file.uri, {
          mimeType: 'application/json',
          dialogTitle: 'Export JignyaKids Progress (JSON)',
        });
        setNotice('Progress JSON ready to save or share!');
      } else {
        setNotice('Sharing is unavailable on this device.');
      }
    } catch {
      setErrorText('Could not export progress data right now.');
    } finally {
      if (tempUri) deleteTempFileBestEffort(tempUri);
      setBusy(false);
    }
  };

  const handleRestore = async () => {
    if (busy) return;
    setBusy(true);
    setErrorText(null);
    try {
      const active = await restoreFamilyPass();
      setFamilyPass(active);
      setNotice(
        active
          ? 'Family Pass restored anonymously!'
          : 'No active Family Pass found — free local tier active.',
      );
    } catch {
      setErrorText('Could not reach the store. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  };

  const handlePurchase = async () => {
    const pkg = selectedPlan === 'annual' ? offerings.annual : offerings.monthly;
    if (!pkg) {
      setErrorText('Store offerings are unavailable right now.');
      return;
    }
    setBusy(true);
    setErrorText(null);
    const res = await purchaseFamilyPassPackage(pkg);
    setBusy(false);
    if (res.cancelled) return;
    if (res.success && res.active) {
      setFamilyPass(true);
      setNotice('JignyaKids Pro unlocked anonymously!');
    } else if (res.error) {
      setErrorText(res.error);
    }
  };

  const handleDeleteCurrentChild = () => {
    if (!activeChildId || activeChildId === EPHEMERAL_CHILD_ID) return;
    Alert.alert(
      `Delete ${activeChildNickname}'s data?`,
      'Erases only this child profile, mastery history, and rewards from this device.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Child',
          style: 'destructive',
          onPress: () => {
            void (async () => {
              try {
                await deleteChildProfile(activeChildId);
                deleteChildProgress(activeChildId);
                const remaining = await listChildProfiles();
                if (remaining.length > 0) {
                  const next = remaining[0];
                  setActiveProfile({
                    childId: next.id,
                    nickname: next.nickname,
                    avatar: next.avatarId,
                    ageBand: next.ageBand,
                  });
                  setNotice(`${activeChildNickname}'s data was removed.`);
                } else {
                  await clearCachedEntitlement();
                  resetAllLocalSettings();
                  router.replace('/onboarding');
                }
              } catch {
                setErrorText('Could not delete this profile right now.');
              }
            })();
          },
        },
      ],
    );
  };

  const handleDeleteAll = () => {
    Alert.alert(
      'Delete ALL local child data?',
      'Permanently erases all sibling profiles, mastery history, local settings, and cached purchase state from this device.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Erase Everything',
          style: 'destructive',
          onPress: () => {
            void (async () => {
              try {
                await deleteAllChildData();
                await clearCachedEntitlement();
                resetAllLocalSettings();
                router.replace('/onboarding');
              } catch {
                setErrorText('Could not erase local data right now.');
              }
            })();
          },
        },
      ],
    );
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.canvasSky }}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + spacing.md,
          paddingBottom: insets.bottom + spacing.section,
        },
      ]}
    >
      {/* Header */}
      <View style={styles.header}>
        <ClayButton
          variant="surface"
          size="sm"
          accessibilityLabel="Close Parent Dashboard"
          onPress={safeGoBack}
          contentStyle={styles.iconCap}
          style={{ width: 56 }}
        >
          <AppIcon name="back" size={24} color={theme.text} />
        </ClayButton>
        <View style={{ flex: 1 }}>
          <Text
            style={[
              typography.title,
              getDyslexiaTextStyle(dyslexiaSpacing, 32),
              { color: theme.text },
            ]}
          >
            {activeChildNickname}&apos;s Report
          </Text>
          <Text style={[typography.caption, { color: theme.textMuted }]}>
            Age {progress.ageYears} ·{' '}
            {saveLocalProgress ? '100% On-Device SQLite' : 'Guest Mode (Not Saved)'}
          </Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.centerRow}>
          <ActivityIndicator color={theme.sky} />
          <Text style={[typography.caption, { color: theme.textMuted }]}>
            Refreshing local records...
          </Text>
        </View>
      ) : null}

      {notice ? (
        <View style={[styles.notice, { backgroundColor: theme.successSoft, borderColor: theme.success }]}>
          <Text style={[typography.caption, { color: theme.successSoftText }]}>{notice}</Text>
        </View>
      ) : null}

      {errorText ? (
        <View style={[styles.notice, { backgroundColor: theme.playSoft, borderColor: theme.playLip }]}>
          <Text style={[typography.caption, { color: theme.playTextOnLight }]}>
            {errorText}
          </Text>
        </View>
      ) : null}

      {/* Real KPI Row */}
      <View style={styles.kpiRow}>
        <View style={[styles.kpiCard, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
          <Text style={[typography.caption, { color: theme.textMuted }]}>Skills Practiced</Text>
          <Text style={[typography.display, { color: theme.text, fontVariant: ['tabular-nums'] }]}>
            {records.length}
          </Text>
          <Text style={[typography.caption, { color: theme.successTextOnLight }]}>
            {records.length === 0 ? 'Start a round!' : 'Saved locally'}
          </Text>
        </View>

        <View style={[styles.kpiCard, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
          <Text style={[typography.caption, { color: theme.textMuted }]}>Mastery Rate</Text>
          <Text style={[typography.display, { color: theme.text, fontVariant: ['tabular-nums'] }]}>
            {records.length > 0 ? `${masteryPct}%` : '—'}
          </Text>
          <Text style={[typography.caption, { color: theme.skyTextOnLight }]}>
            {records.length === 0 ? 'Needs 2+ reviews' : `${progress.stars} ★ earned`}
          </Text>
        </View>
      </View>

      {/* Real Smart Review Queue */}
      <View style={[styles.magicCard, { backgroundColor: theme.magicSoft, borderColor: theme.magic }]}>
        <View style={styles.magicHead}>
          <AppIcon name="psychology" size={22} color={theme.magic} />
          <Text style={[typography.heading, { color: theme.magicSoftText }]}>
            Smart Review Queue
          </Text>
        </View>
        {tricky.length > 0 ? (
          <>
            <Text style={[typography.body, { color: theme.magicSoftText }]}>
              {tricky.length} tricky spot{tricky.length === 1 ? '' : 's'} queued gently for the next Memory Boost:
            </Text>
            <View style={styles.chipsWrap}>
              {tricky.map((r) => (
                <View
                  key={r.skillId}
                  style={[styles.chip, { backgroundColor: theme.surface, borderColor: theme.magic }]}
                >
                  <Text style={[typography.caption, { color: theme.magicSoftText }]}>
                    {r.skillLabel}
                  </Text>
                </View>
              ))}
            </View>
          </>
        ) : (
          <Text style={[typography.body, { color: theme.magicSoftText }]}>
            {records.length > 0
              ? 'Great job! No tricky spots queued right now.'
              : 'No missed skills yet — play a puzzle and SM-2 will track review spots automatically.'}
          </Text>
        )}
      </View>

      {/* Real Subject Mastery */}
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
        <Text style={[typography.heading, { color: theme.text }]}>Subject Progress</Text>
        <MasteryBar
          label="Phonics & Tracing"
          pct={phonicsPct}
          color={theme.sky}
          textColor={theme.text}
          mutedColor={theme.textMuted}
          trackColor={theme.surfaceMuted}
        />
        <MasteryBar
          label="Math & Counting"
          pct={mathPct}
          color={theme.success}
          textColor={theme.text}
          mutedColor={theme.textMuted}
          trackColor={theme.surfaceMuted}
        />
        <MasteryBar
          label="Colors & Shapes"
          pct={logicPct}
          color={theme.magic}
          textColor={theme.text}
          mutedColor={theme.textMuted}
          trackColor={theme.surfaceMuted}
        />
      </View>

      {/* Kindness Journey (narrative compassion report — never a competitive score) */}
      <View style={[styles.card, { backgroundColor: theme.successSoft, borderColor: theme.success }]}>
        <View style={styles.magicHead}>
          <AppIcon name="heart" size={22} color={theme.successTextOnLight} />
          <Text style={[typography.heading, { color: theme.successSoftText }]}>
            Kindness Journey
          </Text>
        </View>
        <Text style={[typography.body, { color: theme.successSoftText }]}>
          {compassionDone.length === 0 && totalCareMoments === 0
            ? `${activeChildNickname} is just starting their animal kindness story. Kindness Quests appear every 3 lessons, and gentle Care taps happen anytime in the Pet Room.`
            : `${activeChildNickname} has shared ${compassionDone.length} Kindness Quest${compassionDone.length === 1 ? '' : 's'} and ${totalCareMoments} gentle caring moment${totalCareMoments === 1 ? '' : 's'} with animal buddies!`}
        </Text>
        {unlockedRealFriends.length > 0 ? (
          <View style={styles.chipsWrap}>
            {unlockedRealFriends.map(([id]) => {
              const c = getCharacterConfig(id);
              return (
                <View
                  key={id}
                  style={[styles.chip, { backgroundColor: theme.surface, borderColor: theme.success }]}
                >
                  <Text style={[typography.caption, { color: theme.successSoftText }]}>
                    Real {c.species} Unlocked
                  </Text>
                </View>
              );
            })}
          </View>
        ) : null}
      </View>

      {/* Quick Tools Navigation Hub */}
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
        <Text style={[typography.heading, { color: theme.text }]}>Parent Suite &amp; Settings</Text>
        <NavRow
          icon="pdf"
          color={theme.primaryTextOnLight}
          title="Weekly Share & Printable PDF"
          subtitle="PII-safe certificate + custom A4 worksheet"
          onPress={() => router.push('/parent/share-hub')}
          theme={theme}
        />
        <NavRow
          icon="calm"
          color={theme.successTextOnLight}
          title="Sensory & Calm Focus Mode"
          subtitle="Muted palette, zero timers, dyslexia spacing"
          onPress={() => router.push('/settings/calm-focus')}
          theme={theme}
        />
        <NavRow
          icon="globe"
          color={theme.skyTextOnLight}
          title="Native Bilingual Bridge"
          subtitle="English + Hindi / Kannada / Tamil / Telugu / Spanish"
          onPress={() => router.push('/settings/bilingual')}
          theme={theme}
        />
        <NavRow
          icon="family"
          color={theme.playTextOnLight}
          title="Parent-Child Bedtime Co-Play"
          subtitle="Ad-free bonding clue game"
          onPress={() => router.push('/game/co-play')}
          theme={theme}
        />
        <NavRow
          icon="child"
          color={theme.magic}
          title="Multi-Child Profile Switcher"
          subtitle="Switch or add local sibling profiles"
          onPress={() => router.push('/profile-switcher')}
          theme={theme}
        />
        <NavRow
          icon="shield"
          color={theme.successTextOnLight}
          title="Bundled Offline Status"
          subtitle="Installed local content & Airplane Mode check"
          onPress={() => router.push('/parent/offline-status')}
          theme={theme}
        />
        <NavRow
          icon="speaker"
          color={theme.skyTextOnLight}
          title="Regional Voice Checker"
          subtitle="Check offline Kannada, Hindi & Indic TTS packs"
          onPress={() => router.push('/parent/offline-status?section=voices')}
          theme={theme}
        />
        <NavRow
          icon="shield"
          color={theme.successTextOnLight}
          title="Parental Consent & Privacy"
          subtitle="DPDP Act S.9 · COPPA · GDPR-K controls"
          onPress={() => router.push('/parent/consent')}
          theme={theme}
        />
        {__DEV__ ? (
          <NavRow
            icon="pets"
            color={theme.magic}
            title="3D Character Showcase (Dev)"
            subtitle="Preview all 10 procedural claymorphic buddies"
            onPress={() => router.push('/(dev)/character-showcase')}
            theme={theme}
          />
        ) : null}
      </View>

      {/* Bedtime Lock Slider */}
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
        <View style={styles.sliderHead}>
          <Text style={[typography.heading, { color: theme.text }]}>
            Bedtime Lock Timer
          </Text>
          <Text style={[typography.labelMd, { color: theme.magic, fontVariant: ['tabular-nums'] }]}>
            {bedtimeLimitMinutes === 0 ? 'Off' : `${bedtimeLimitMinutes} min`}
          </Text>
        </View>
        <Host matchContents>
          <Slider
            value={bedtimeLimitMinutes}
            min={0}
            max={60}
            step={5}
            onValueChange={handleSliderChange}
          />
        </Host>
        <Text style={[typography.caption, { color: theme.textMuted }]}>
          Shows Sleepy Jiggy lock screen gently when time is up. Persists across app restarts.
        </Text>
      </View>

      {/* Honest Paywall Card */}
      <View
        style={[
          styles.paywallCard,
          {
            backgroundColor: theme.surface,
            borderColor: theme.primaryLip,
            boxShadow: calmFocusMode ? undefined : clay.cardShadow,
          },
        ]}
      >
        <View style={[styles.trialBadge, { backgroundColor: theme.primary }]}>
          <Text style={[typography.caption, { color: theme.primaryText }]}>
            {familyPass ? 'PRO ACTIVE (ANONYMOUS)' : storeKeysPresent ? 'OPTIONAL UPGRADE' : 'LOCAL FREE BUILD'}
          </Text>
        </View>
        <Text style={[typography.title, { color: theme.text }]}>JignyaKids Pro</Text>
        <Text style={[typography.body, { color: theme.textMuted }]}>
          100% Ad-Free · Offline Mode · Anonymous receipt validation only
        </Text>

        {storeKeysPresent && (offerings.annual || offerings.monthly) ? (
          <>
            <View style={styles.planRow}>
              {offerings.annual ? (
                <Pressable
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selectedPlan === 'annual' }}
                  onPress={() => setSelectedPlan('annual')}
                  style={[
                    styles.planBox,
                    {
                      backgroundColor:
                        selectedPlan === 'annual' ? theme.primarySoft : theme.canvasSky,
                      borderColor:
                        selectedPlan === 'annual' ? theme.primaryLip : theme.borderSubtle,
                    },
                  ]}
                >
                  <Text style={[typography.caption, { color: theme.successTextOnLight }]}>
                    Annual
                  </Text>
                  <Text style={[typography.heading, { color: theme.text }]}>
                    {offerings.annual.product.priceString}
                  </Text>
                </Pressable>
              ) : null}
              {offerings.monthly ? (
                <Pressable
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selectedPlan === 'monthly' }}
                  onPress={() => setSelectedPlan('monthly')}
                  style={[
                    styles.planBox,
                    {
                      backgroundColor:
                        selectedPlan === 'monthly' ? theme.primarySoft : theme.canvasSky,
                      borderColor:
                        selectedPlan === 'monthly' ? theme.primaryLip : theme.borderSubtle,
                    },
                  ]}
                >
                  <Text style={[typography.caption, { color: theme.textMuted }]}>Monthly</Text>
                  <Text style={[typography.heading, { color: theme.text }]}>
                    {offerings.monthly.product.priceString}
                  </Text>
                </Pressable>
              ) : null}
            </View>
            <ClayButton
              variant="primary"
              size="lg"
              disabled={busy}
              label={busy ? 'Connecting...' : 'Continue with Store Checkout'}
              fullWidth
              onPress={() => void handlePurchase()}
            />
          </>
        ) : (
          <View
            style={[
              styles.notice,
              { backgroundColor: theme.canvasSky, borderColor: theme.borderSubtle },
            ]}
          >
            <Text style={[typography.caption, { color: theme.textMuted }]}>
              Subscriptions are disabled in this local build (all V1 activities are playable free offline).
            </Text>
          </View>
        )}
      </View>

      {/* Privacy & Data Portability Footer */}
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
        <Text style={[typography.caption, { color: theme.textMuted }]}>
          Store target: {appStoreTarget} · Ads: {adStatus.reason}
        </Text>

        <ClayButton
          variant="sky"
          size="sm"
          icon="download"
          disabled={busy}
          label="Export Progress Data (JSON)"
          fullWidth
          onPress={() => void handleExportJson()}
        />

        <View style={styles.footerBtns}>
          <ClayButton
            variant="surface"
            size="sm"
            disabled={busy}
            label="Restore Purchases"
            onPress={() => void handleRestore()}
            style={{ flex: 1 }}
          />
          <ClayButton
            variant="surface"
            size="sm"
            label="Privacy Policy"
            onPress={() => {
              void openExternalUrlSafely('https://jignyakids.com/privacy').then((res) => {
                if (!res.ok) setErrorText(res.error ?? 'Could not open link.');
              });
            }}
            style={{ flex: 1 }}
          />
        </View>

        {activeChildId && activeChildId !== EPHEMERAL_CHILD_ID ? (
          <ClayButton
            variant="surface"
            size="sm"
            label={`Delete ${activeChildNickname}'s Profile`}
            fullWidth
            onPress={handleDeleteCurrentChild}
          />
        ) : null}

        <ClayButton
          variant="play"
          size="sm"
          label="Delete All Child Data"
          fullWidth
          onPress={handleDeleteAll}
        />
      </View>
    </ScrollView>
  );
}

function MasteryBar({
  label,
  pct,
  color,
  textColor,
  mutedColor,
  trackColor,
}: {
  label: string;
  pct: number | null;
  color: string;
  textColor: string;
  mutedColor: string;
  trackColor: string;
}) {
  return (
    <View style={{ gap: 4 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={[typography.bodyBold, { color: textColor }]}>{label}</Text>
        <Text
          style={[
            typography.bodyBold,
            { color: pct === null ? mutedColor : textColor, fontVariant: ['tabular-nums'] },
          ]}
        >
          {pct === null ? 'Not played' : `${pct}%`}
        </Text>
      </View>
      <View style={{ height: 12, borderRadius: 999, backgroundColor: trackColor, overflow: 'hidden' }}>
        <View
          style={{
            width: `${pct ?? 0}%`,
            height: '100%',
            backgroundColor: color,
            borderRadius: 999,
          }}
        />
      </View>
    </View>
  );
}

function NavRow({
  icon,
  color,
  title,
  subtitle,
  onPress,
  theme,
}: {
  icon: AppIconName;
  color: string;
  title: string;
  subtitle: string;
  onPress: () => void;
  theme: ReturnType<typeof getThemePalette>;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${subtitle}`}
      onPress={onPress}
      style={styles.navRow}
    >
      <View style={[styles.navIcon, { backgroundColor: theme.canvasSky }]}>
        <AppIcon name={icon} size={22} color={color} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[typography.bodyBold, { color: theme.text }]}>{title}</Text>
        <Text style={[typography.caption, { color: theme.textMuted }]}>{subtitle}</Text>
      </View>
      <AppIcon name="chevronRight" size={20} color={theme.textMuted} />
    </Pressable>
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
  notice: {
    borderRadius: radius.md,
    borderWidth: 1.5,
    padding: spacing.sm + 2,
  },
  kpiRow: {
    flexDirection: 'row',
    gap: spacing.sm + 2,
  },
  kpiCard: {
    flex: 1,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    padding: spacing.md,
    gap: 2,
  },
  magicCard: {
    borderRadius: radius.lg,
    borderWidth: 2,
    padding: spacing.md,
    gap: spacing.sm,
  },
  magicHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs + 2,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
    borderWidth: 1.5,
  },
  card: {
    borderRadius: radius.lg,
    borderWidth: 1.5,
    padding: spacing.md,
    gap: spacing.sm + 2,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    paddingVertical: 8,
    minHeight: touchTarget.min,
  },
  navIcon: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sliderHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  paywallCard: {
    borderRadius: radius.xl,
    borderWidth: 2.5,
    padding: spacing.lg,
    gap: spacing.sm + 2,
  },
  trialBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  planRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  planBox: {
    flex: 1,
    borderRadius: radius.lg,
    borderWidth: 2.5,
    padding: spacing.md,
    alignItems: 'center',
    gap: 2,
  },
  footerBtns: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
});
