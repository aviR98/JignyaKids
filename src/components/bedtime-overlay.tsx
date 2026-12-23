import { useEffect, useRef, useState } from 'react';
import { AppState, BackHandler, Modal, StyleSheet, Text, View } from 'react-native';

import { AppIcon } from '@/components/app-icon';
import { ClayButton } from '@/components/clay-button';
import { JiggyMascot } from '@/components/jiggy-mascot';
import { ParentalGate } from '@/components/parental-gate';
import { speakPrompt, stopSpeech } from '@/services/audio';
import { selectActiveProgress, useAppStore } from '@/store/useAppStore';
import { getThemePalette, radius, spacing, typography } from '@/theme/tokens';

/**
 * Twilight Indigo Sleepy Jiggy Curfew Lock (uses theme.bedtimeStart -> theme.bedtimeEnd).
 * - Uses full-screen native <Modal> + Android BackHandler so it covers all modal windows
 *   and cannot be dismissed by hardware back or force-quit (sessionStartedAt is persisted).
 * - Immediately stops active speech on lock and listens for AppState foreground returns.
 * - Never stacks two RN Modals simultaneously (swaps to ParentalGate cleanly).
 */
export function BedtimeOverlay() {
  const bedtimeLimitMinutes = useAppStore((s) => s.bedtimeLimitMinutes);
  const sessionStartedAt = useAppStore((s) => s.sessionStartedAt);
  const onboardingCompleted = useAppStore((s) => s.onboardingCompleted);
  const resetSessionTimer = useAppStore((s) => s.resetSessionTimer);
  const progress = useAppStore(selectActiveProgress);
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const soundEnabled = useAppStore((s) => s.soundEnabled);
  const theme = getThemePalette(calmFocusMode);

  const [clockNow, setClockNow] = useState<number>(() => Date.now());
  const [gateOpen, setGateOpen] = useState(false);
  const [storyPlaying, setStoryPlaying] = useState(false);
  const prevLockedRef = useRef(false);

  const isLocked =
    onboardingCompleted &&
    bedtimeLimitMinutes > 0 &&
    sessionStartedAt !== null &&
    clockNow - sessionStartedAt >= bedtimeLimitMinutes * 60 * 1000;

  useEffect(() => {
    if (!onboardingCompleted || bedtimeLimitMinutes <= 0 || !sessionStartedAt) {
      return;
    }

    const tick = () => setClockNow(Date.now());
    const timer = setInterval(tick, 5_000);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        tick();
      } else {
        setStoryPlaying(false);
      }
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [onboardingCompleted, bedtimeLimitMinutes, sessionStartedAt]);

  // Stop any playing game/story voiceover the instant curfew locks in.
  useEffect(() => {
    if (isLocked && !prevLockedRef.current) {
      void stopSpeech();
      setStoryPlaying(false);
    }
    prevLockedRef.current = isLocked;
  }, [isLocked]);

  // Block Android hardware back button while bedtime curfew is active.
  useEffect(() => {
    if (!isLocked) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => sub.remove();
  }, [isLocked]);

  useEffect(() => {
    return () => {
      void stopSpeech();
    };
  }, []);

  if (!isLocked) return null;

  const handleStory = async () => {
    if (storyPlaying) {
      await stopSpeech();
      setStoryPlaying(false);
      return;
    }
    setStoryPlaying(true);
    const started = await speakPrompt(
      'Goodnight moon, goodnight stars, goodnight little explorer. Jiggy is curling up by the warm treehouse, resting happily until tomorrow morning.',
      {
        gentlePacing: true,
        rate: 0.72,
        pitch: 0.96,
        soundEnabled,
        onDone: () => setStoryPlaying(false),
        onStopped: () => setStoryPlaying(false),
        onError: () => setStoryPlaying(false),
      },
    );
    if (!started) {
      setStoryPlaying(false);
    }
  };

  const hasTodayStats =
    progress.sessionPhonicsSounds > 0 || progress.sessionMathFacts > 0;

  return (
    <>
      <Modal
        visible={!gateOpen}
        transparent={false}
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => {
          // Intentionally blocked — requires Parent Unlock.
        }}
      >
        <View style={[styles.overlay, { backgroundColor: theme.bedtimeStart }]}>
          <View
            style={[
              styles.card,
              {
                backgroundColor: theme.bedtimeEnd,
                borderColor: theme.bedtimeSurface,
              },
            ]}
          >
            <View style={styles.starsRow}>
              <AppIcon name="moon" size={26} color={theme.primary} />
              <AppIcon name="star" size={20} color={theme.primarySoft} />
              <AppIcon name="star" size={16} color={theme.primary} />
            </View>

            <JiggyMascot mood="sleepy" size="lg" circular />

            <Text style={[typography.display, { color: theme.bedtimeText, textAlign: 'center' }]}>
              Zzz... Jiggy is sleepy!
            </Text>
            <Text
              style={[
                typography.bodyLg,
                { color: theme.bedtimeText, opacity: 0.9, textAlign: 'center' },
              ]}
            >
              See you tomorrow for more adventures!
            </Text>

            {/* Real Today's Playtime Summary (zero fabricated numbers) */}
            <View
              style={[
                styles.summaryCard,
                {
                  backgroundColor: theme.bedtimeSurface,
                  borderColor: 'rgba(255,255,255,0.16)',
                },
              ]}
            >
              <View style={styles.summaryHeader}>
                <AppIcon name="trending" size={18} color={theme.primary} />
                <Text style={[typography.labelMd, { color: theme.primary }]}>
                  Today&apos;s Playtime Summary
                </Text>
              </View>
              {hasTodayStats ? (
                <View style={styles.statsRow}>
                  <Text style={[typography.bodyBold, { color: theme.bedtimeText }]}>
                    {progress.sessionPhonicsSounds} Phonics Skills
                  </Text>
                  <Text style={[typography.bodyBold, { color: theme.bedtimeText }]}>
                    {progress.sessionMathFacts} Math Facts
                  </Text>
                </View>
              ) : (
                <Text style={[typography.body, { color: theme.bedtimeText, opacity: 0.88 }]}>
                  Cozy rest time! Sweet dreams until your next adventure.
                </Text>
              )}
            </View>

            <ClayButton
              variant="magic"
              icon={storyPlaying ? 'mute' : 'music'}
              label={
                !soundEnabled
                  ? 'Sound Muted in Settings'
                  : storyPlaying
                    ? 'Stop Bedtime Story'
                    : 'Play Calm Bedtime Story'
              }
              disabled={!soundEnabled}
              fullWidth
              onPress={() => void handleStory()}
            />

            <ClayButton
              variant="bedtime"
              icon="lock"
              label="Parent Unlock"
              fullWidth
              onPress={() => {
                void stopSpeech();
                setStoryPlaying(false);
                setGateOpen(true);
              }}
            />
          </View>
        </View>
      </Modal>

      <ParentalGate
        visible={gateOpen}
        reason="Unlock to restart today's play timer"
        onCancel={() => setGateOpen(false)}
        onSuccess={() => {
          setGateOpen(false);
          void stopSpeech();
          setStoryPlaying(false);
          resetSessionTimer();
          setClockNow(Date.now());
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    borderWidth: 2,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.md,
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  summaryCard: {
    width: '100%',
    borderRadius: radius.lg,
    borderWidth: 1.5,
    padding: spacing.md,
    gap: spacing.xs + 2,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
});
