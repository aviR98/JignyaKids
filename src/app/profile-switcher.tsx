import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/app-icon';
import { AVATAR_OPTIONS, AvatarBadge } from '@/components/avatar-badge';
import { ClayButton } from '@/components/clay-button';
import { ClaySheet } from '@/components/clay-sheet';
import { JiggyMascot } from '@/components/jiggy-mascot';
import { ParentalGate } from '@/components/parental-gate';
import { SpeakerButton } from '@/components/speaker-button';
import {
  createChildProfile,
  listChildProfiles,
  type ChildProfileRow,
} from '@/db/sqlite';
import {
  ageYearsToBand,
  createDefaultChildProgress,
  useAppStore,
  type ExplorerAvatarId,
} from '@/store/useAppStore';
import {
  clay,
  fonts,
  getThemePalette,
  radius,
  spacing,
  touchTarget,
  typography,
} from '@/theme/tokens';

/**
 * Multi-child local-only profile switcher using ClaySheet for Add Sibling.
 * Displays real isolated per-child level & streak (zero fabricated sibling stats).
 */
export default function ProfileSwitcherScreen() {
  const insets = useSafeAreaInsets();
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const activeChildId = useAppStore((s) => s.activeChildId);
  const childProgressById = useAppStore((s) => s.childProgressById);
  const saveLocalProgress = useAppStore((s) => s.consentFlags.saveLocalProgress);
  const setActiveProfile = useAppStore((s) => s.setActiveProfile);
  const theme = getThemePalette(calmFocusMode);

  const [profiles, setProfiles] = useState<ChildProfileRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [gateMode, setGateMode] = useState<'none' | 'dashboard' | 'add-sibling'>('none');
  const [newName, setNewName] = useState('');
  const [newAvatar, setNewAvatar] = useState<ExplorerAvatarId>('mochi');
  const [newAgeBand, setNewAgeBand] = useState<{ label: string; years: number }>({
    label: '4–5 yrs',
    years: 5,
  });
  const [saving, setSaving] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    setErrorText(null);
    try {
      const rows = saveLocalProgress ? await listChildProfiles() : [];
      setProfiles(rows);
    } catch {
      setErrorText('Could not load saved profiles on this device.');
    } finally {
      setLoading(false);
    }
  }, [saveLocalProgress]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  const handleSelect = (p: ChildProfileRow) => {
    setActiveProfile({
      childId: p.id,
      nickname: p.nickname,
      avatar: p.avatarId,
      ageBand: p.ageBand,
    });
    router.replace('/(tabs)/map');
  };

  const handleCreateSibling = async () => {
    if (saving) return;
    if (!saveLocalProgress) {
      setErrorText('Enable "Save Learning Progress Locally" in Parent Consent to add sibling profiles.');
      setSheetOpen(false);
      return;
    }
    setSaving(true);
    setErrorText(null);
    try {
      const created = await createChildProfile({
        nickname: newName.trim() || 'Explorer',
        avatarId: newAvatar,
        ageBand: ageYearsToBand(newAgeBand.years),
      });
      setActiveProfile({
        childId: created.id,
        nickname: created.nickname,
        avatar: created.avatarId,
        ageBand: created.ageBand,
        ageYears: newAgeBand.years,
      });
      setSheetOpen(false);
      setNewName('');
      router.replace('/(tabs)/map');
    } catch {
      setErrorText('Could not create sibling profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.canvasSky }}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + spacing.md,
            paddingBottom: insets.bottom + spacing.xl,
          },
        ]}
      >
        {/* Top bar */}
        <View style={styles.topBar}>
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

          <View style={styles.rightBtns}>
            <SpeakerButton
              compact
              text="Who is playing today? Tap your explorer to jump back in!"
            />
            <ClayButton
              variant="surface"
              accessibilityLabel="Parent Dashboard"
              onPress={() => setGateMode('dashboard')}
              contentStyle={styles.iconCap}
              style={{ width: 56 }}
            >
              <AppIcon name="lock" size={22} color={theme.text} />
            </ClayButton>
          </View>
        </View>

        <View style={styles.heroWrap}>
          <View style={styles.cloudsRow}>
            <AppIcon name="cloud" size={32} color={theme.surface} />
            <AppIcon name="sun" size={36} color={theme.primary} />
            <AppIcon name="cloud" size={28} color={theme.surface} />
          </View>
          <JiggyMascot mood="happy" size="md" circular />
          <Text style={[typography.display, { color: theme.text, textAlign: 'center' }]}>
            Who&apos;s Playing Today?
          </Text>
          <Text style={[typography.body, { color: theme.textMuted, textAlign: 'center' }]}>
            Each explorer keeps their own stars, stickers &amp; review queue!
          </Text>
        </View>

        {errorText ? (
          <View style={[styles.notice, { backgroundColor: theme.playSoft, borderColor: theme.playLip }]}>
            <Text style={[typography.caption, { color: theme.playTextOnLight }]}>
              {errorText}
            </Text>
          </View>
        ) : null}

        {loading ? (
          <View style={{ paddingVertical: spacing.xl, alignItems: 'center' }}>
            <ActivityIndicator size="large" color={theme.sky} />
          </View>
        ) : (
          <View style={styles.grid}>
            {profiles.length === 0 ? (
              <View style={[styles.emptyCard, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
                <Text style={[typography.bodyBold, { color: theme.text, textAlign: 'center' }]}>
                  {saveLocalProgress
                    ? 'No saved explorer profiles yet — tap Add Sibling below!'
                    : 'Playing in Offline Guest Mode. Enable local saving inside Parent Consent to keep multiple sibling profiles.'}
                </Text>
              </View>
            ) : null}

            {profiles.map((profile) => {
              const isActive = profile.id === activeChildId;
              const stats =
                childProgressById[profile.id] ?? createDefaultChildProgress();
              return (
                <Pressable
                  key={profile.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Play as ${profile.nickname}, Level ${stats.level}`}
                  onPress={() => handleSelect(profile)}
                  style={[
                    styles.profileCard,
                    {
                      backgroundColor: theme.surface,
                      borderColor: isActive ? theme.primaryLip : theme.borderSubtle,
                      borderBottomWidth: 6,
                      boxShadow: calmFocusMode ? undefined : clay.cardShadow,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.lvlBadge,
                      { backgroundColor: theme.primary, borderColor: theme.primaryLip },
                    ]}
                  >
                    <Text style={[typography.caption, { color: theme.primaryText }]}>
                      Lvl {stats.level}
                    </Text>
                  </View>

                  <AvatarBadge avatarId={profile.avatarId} size={84} />

                  <Text style={[typography.heading, { color: theme.text }]}>
                    {profile.nickname}
                  </Text>

                  <View
                    style={[
                      styles.streakPill,
                      { backgroundColor: theme.playSoft, borderColor: theme.play },
                    ]}
                  >
                    <AppIcon name="flame" size={14} color={theme.playTextOnLight} />
                    <Text style={[typography.caption, { color: theme.playSoftText }]}>
                      {stats.streakDays}d · {stats.stars} ★
                    </Text>
                  </View>
                </Pressable>
              );
            })}

            {/* Add Sibling Card (gated behind ParentalGate per Stitch wireframes) */}
            <Pressable
              testID="add-sibling-btn"
              accessibilityRole="button"
              accessibilityLabel="Add Sibling profile, grown-ups only"
              onPress={() => setGateMode('add-sibling')}
              style={[
                styles.addCard,
                {
                  backgroundColor: theme.canvasWarm,
                  borderColor: theme.borderSubtle,
                },
              ]}
            >
              <View style={[styles.addCircle, { backgroundColor: theme.skySoft }]}>
                <AppIcon name="add" size={32} color={theme.skyTextOnLight} />
              </View>
              <Text style={[typography.heading, { color: theme.text }]}>
                Add Sibling
              </Text>
              <Text style={[typography.caption, { color: theme.textMuted }]}>
                Parent Gate · Local only
              </Text>
            </Pressable>
          </View>
        )}
      </ScrollView>

      <ClaySheet visible={sheetOpen} onDismiss={() => setSheetOpen(false)}>
        <View style={styles.sheetBody}>
          <Text style={[typography.title, { color: theme.text }]}>
            Add Explorer Sibling
          </Text>
          <TextInput
            value={newName}
            onChangeText={setNewName}
            placeholder="Nickname (optional)"
            placeholderTextColor={theme.textMuted}
            maxLength={18}
            accessibilityLabel="Sibling nickname"
            style={[
              styles.sheetInput,
              {
                backgroundColor: theme.surface,
                borderColor: theme.borderSubtle,
                color: theme.text,
              },
            ]}
          />
          <View style={styles.avatarGrid}>
            {AVATAR_OPTIONS.map((item) => (
              <Pressable
                key={item.id}
                accessibilityRole="radio"
                accessibilityState={{ checked: newAvatar === item.id }}
                accessibilityLabel={item.label}
                onPress={() => setNewAvatar(item.id)}
                style={[
                  styles.sheetAvatar,
                  {
                    borderColor:
                      newAvatar === item.id ? theme.sky : theme.borderSubtle,
                    backgroundColor: theme.surface,
                  },
                ]}
              >
                <AvatarBadge avatarId={item.id} size={44} showLabel />
              </Pressable>
            ))}
          </View>
          <View style={styles.ageRow}>
            {[
              { label: '2.5–3 yrs', years: 3 },
              { label: '4–5 yrs', years: 5 },
              { label: '6–7 yrs', years: 7 },
              { label: '8–9 yrs', years: 9 },
            ].map((band) => (
              <Pressable
                key={band.label}
                accessibilityRole="radio"
                accessibilityState={{ checked: newAgeBand.label === band.label }}
                accessibilityLabel={`Age ${band.label}`}
                onPress={() => setNewAgeBand(band)}
                style={[
                  styles.ageBtn,
                  {
                    backgroundColor:
                      newAgeBand.label === band.label ? theme.primary : theme.surface,
                    borderColor:
                      newAgeBand.label === band.label ? theme.primaryLip : theme.borderSubtle,
                  },
                ]}
              >
                <Text style={[typography.bodyBold, { color: theme.text }]}>
                  {band.label}
                </Text>
              </Pressable>
            ))}
          </View>
          <ClayButton
            variant="success"
            size="lg"
            disabled={saving}
            label={saving ? 'Creating...' : 'Create Explorer'}
            fullWidth
            onPress={() => void handleCreateSibling()}
          />
        </View>
      </ClaySheet>

      <ParentalGate
        visible={gateMode !== 'none'}
        reason={
          gateMode === 'add-sibling'
            ? 'Confirm as a grown-up to add a sibling profile'
            : 'Enter Parent Dashboard & settings'
        }
        onCancel={() => setGateMode('none')}
        onSuccess={() => {
          const next = gateMode;
          setGateMode('none');
          if (next === 'add-sibling') {
            setSheetOpen(true);
          } else if (next === 'dashboard') {
            router.push('/parent/dashboard');
          }
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.lg,
    gap: spacing.lg,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rightBtns: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
  },
  iconCap: {
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  heroWrap: {
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  cloudsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xl,
  },
  notice: {
    borderRadius: radius.md,
    borderWidth: 1.5,
    padding: spacing.sm + 2,
  },
  emptyCard: {
    width: '100%',
    borderRadius: radius.lg,
    borderWidth: 1.5,
    padding: spacing.md,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  profileCard: {
    width: '47%',
    flexGrow: 1,
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    borderWidth: 2,
    padding: spacing.md,
    alignItems: 'center',
    gap: spacing.xs + 2,
    position: 'relative',
  },
  lvlBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.full,
    borderWidth: 1.5,
  },
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
    borderWidth: 1.5,
  },
  addCard: {
    width: '47%',
    flexGrow: 1,
    minHeight: 196,
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    borderWidth: 2.5,
    borderStyle: 'dashed',
    padding: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs + 2,
  },
  addCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetBody: {
    alignSelf: 'stretch',
    gap: spacing.md,
  },
  sheetInput: {
    minHeight: touchTarget.min,
    borderRadius: radius.md,
    borderWidth: 2,
    paddingHorizontal: spacing.md,
    fontFamily: fonts.bodyBold,
    fontSize: 16,
  },
  avatarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs + 2,
  },
  sheetAvatar: {
    width: '31%',
    flexGrow: 1,
    alignItems: 'center',
    padding: 6,
    borderRadius: radius.md,
    borderWidth: 2.5,
  },
  ageRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  ageBtn: {
    width: '47%',
    flexGrow: 1,
    minHeight: touchTarget.min,
    borderRadius: radius.md,
    borderWidth: 2,
    borderBottomWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
