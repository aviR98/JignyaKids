import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { AppIcon } from '@/components/app-icon';
import { useAppStore } from '@/store/useAppStore';
import {
  clay,
  fonts,
  getThemePalette,
  radius,
  spacing,
  touchTarget,
  typography,
} from '@/theme/tokens';

export type ParentalGateProps = {
  visible: boolean;
  reason?: string;
  onSuccess: () => void;
  onCancel: () => void;
};

type MathChallenge = {
  prompt: string;
  answer: number;
};

const HARD_FACTORS_A = [7, 8, 9, 11, 12, 13] as const;
const HARD_FACTORS_B = [6, 7, 8, 9, 11, 12] as const;
const MAX_TRIES_BEFORE_COOLDOWN = 3;
const COOLDOWN_SECONDS = 20;

function createChallenge(): MathChallenge {
  const a = HARD_FACTORS_A[Math.floor(Math.random() * HARD_FACTORS_A.length)];
  const b = HARD_FACTORS_B[Math.floor(Math.random() * HARD_FACTORS_B.length)];
  return {
    prompt: `${a} × ${b} = ?`,
    answer: a * b,
  };
}

const KEY_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['back', '0', 'enter'],
] as const;

function ParentalGateBody({
  reason,
  onSuccess,
  onCancel,
}: Omit<ParentalGateProps, 'visible'>) {
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const theme = getThemePalette(calmFocusMode);

  const [challenge, setChallenge] = useState<MathChallenge>(() => createChallenge());
  const [entry, setEntry] = useState('');
  const [errorText, setErrorText] = useState<string | null>(null);
  const [wrongCount, setWrongCount] = useState(0);
  const [cooldownSec, setCooldownSec] = useState(0);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const t = setInterval(() => {
      setCooldownSec((prev) => {
        if (prev <= 1) {
          setChallenge(createChallenge());
          setErrorText(null);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [cooldownSec]);

  const handleKey = useCallback(
    (key: string) => {
      if (cooldownSec > 0) return;
      void Haptics.selectionAsync().catch(() => {});

      if (key === 'back') {
        setEntry((prev) => prev.slice(0, -1));
        setErrorText(null);
        return;
      }
      if (key === 'enter') {
        if (entry.length === 0) {
          setErrorText('Type your answer first');
          return;
        }
        if (Number(entry) === challenge.answer) {
          setErrorText(null);
          setWrongCount(0);
          onSuccess();
        } else {
          const nextWrong = wrongCount + 1;
          setWrongCount(nextWrong);
          setEntry('');
          if (nextWrong >= MAX_TRIES_BEFORE_COOLDOWN) {
            setWrongCount(0);
            setCooldownSec(COOLDOWN_SECONDS);
            setErrorText(null);
          } else {
            setErrorText('Not quite — try this fresh puzzle!');
            setChallenge(createChallenge());
          }
        }
        return;
      }
      setErrorText(null);
      setEntry((prev) => (prev.length < 3 ? `${prev}${key}` : prev));
    },
    [cooldownSec, entry, challenge.answer, wrongCount, onSuccess],
  );

  return (
    <View style={styles.backdrop}>
      <View
        accessibilityViewIsModal
        style={[
          styles.card,
          {
            backgroundColor: theme.surface,
            borderColor: theme.borderSubtle,
            boxShadow: clay.modalShadow,
          },
        ]}
      >
        <View style={styles.headerRow}>
          <View style={styles.titleCluster}>
            <View
              style={[
                styles.shieldBadge,
                { backgroundColor: theme.canvasSky, borderColor: theme.borderSubtle },
              ]}
            >
              <AppIcon name="shield" size={22} color={theme.text} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[typography.heading, { color: theme.text }]}>
                Grown-Ups Only
              </Text>
              <Text style={[typography.body, { color: theme.textMuted, fontSize: 13 }]}>
                {reason}
              </Text>
            </View>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close parental gate"
            hitSlop={10}
            onPress={onCancel}
            style={[styles.closeBtn, { backgroundColor: theme.canvasSky }]}
          >
            <AppIcon name="close" size={20} color={theme.textMuted} />
          </Pressable>
        </View>

        <View
          style={[
            styles.challengeBox,
            {
              backgroundColor: theme.canvasSky,
              borderColor: theme.borderSubtle,
            },
          ]}
        >
          {cooldownSec > 0 ? (
            <View testID="gate-cooldown-banner" style={{ alignItems: 'center', gap: spacing.sm }}>
              <AppIcon name="clock" size={28} color={theme.playTextOnLight} />
              <Text style={[typography.heading, { color: theme.text, textAlign: 'center' }]}>
                Quick Pause
              </Text>
              <Text style={[typography.body, { color: theme.textMuted, textAlign: 'center' }]}>
                Too many tries. Ask a grown-up in {cooldownSec}s.
              </Text>
            </View>
          ) : (
            <>
              <Text style={[typography.body, { color: theme.textMuted }]}>
                Solve to continue:
              </Text>
              <Text
                testID="gate-math-prompt"
                accessibilityRole="header"
                style={[typography.display, { color: theme.text, fontVariant: ['tabular-nums'] }]}
              >
                {challenge.prompt}
              </Text>
              <View
                testID="gate-input"
                style={[
                  styles.answerBox,
                  {
                    backgroundColor: theme.surface,
                    borderColor: errorText ? theme.playLip : theme.sky,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.answerText,
                    { color: entry ? theme.text : theme.disabledText },
                  ]}
                >
                  {entry || '—'}
                </Text>
              </View>
              {errorText ? (
                <Text style={[typography.caption, { color: theme.playTextOnLight }]}>
                  {errorText}
                </Text>
              ) : null}
            </>
          )}
        </View>

        <View style={styles.keypad}>
          {KEY_ROWS.map((row, rowIdx) => (
            <View key={rowIdx} style={styles.keyRow}>
              {row.map((key) => {
                const isBack = key === 'back';
                const isEnter = key === 'enter';
                const disabled = cooldownSec > 0;
                return (
                  <Pressable
                    key={key}
                    testID={isEnter ? 'gate-submit-btn' : isBack ? 'gate-back-btn' : `gate-key-${key}`}
                    disabled={disabled}
                    accessibilityRole="button"
                    accessibilityState={{ disabled }}
                    accessibilityLabel={
                      isBack ? 'Backspace' : isEnter ? 'Enter answer' : key
                    }
                    onPress={() => handleKey(key)}
                    style={({ pressed }) => [
                      styles.key,
                      {
                        opacity: disabled ? 0.5 : 1,
                        backgroundColor: isEnter
                          ? theme.sky
                          : isBack
                            ? theme.surfaceMuted
                            : theme.canvasSky,
                        borderColor: isEnter ? theme.skyLip : theme.borderSubtle,
                        borderBottomWidth: pressed && !disabled ? 1 : 4,
                        transform: [{ translateY: pressed && !disabled ? 2 : 0 }],
                      },
                    ]}
                  >
                    {isBack ? (
                      <AppIcon name="backspace" size={22} color={theme.text} />
                    ) : isEnter ? (
                      <Text
                        style={[
                          typography.labelMd,
                          { color: theme.skyText, fontFamily: fonts.headline },
                        ]}
                      >
                        Enter
                      </Text>
                    ) : (
                      <Text style={[styles.digitText, { color: theme.text }]}>
                        {key}
                      </Text>
                    )}
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

/**
 * Mounts ParentalGateBody only while visible so challenge, entry, and cooldown
 * reset automatically with zero effect-driven setState.
 */
export function ParentalGate({
  visible,
  reason = "Verify you're an adult to continue",
  onSuccess,
  onCancel,
}: ParentalGateProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      {visible ? (
        <ParentalGateBody reason={reason} onSuccess={onSuccess} onCancel={onCancel} />
      ) : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(30, 41, 59, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    borderWidth: 2,
    padding: spacing.xl,
    gap: spacing.lg,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  titleCluster: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  shieldBadge: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtn: {
    width: touchTarget.min,
    height: touchTarget.min,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  challengeBox: {
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    borderWidth: 2,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 164,
    justifyContent: 'center',
  },
  answerBox: {
    width: 148,
    height: touchTarget.min,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  answerText: {
    fontFamily: fonts.mono,
    fontSize: 28,
    fontVariant: ['tabular-nums'],
  },
  keypad: {
    gap: spacing.sm,
  },
  keyRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  key: {
    flex: 1,
    minHeight: touchTarget.min,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  digitText: {
    fontFamily: fonts.mono,
    fontSize: 24,
    fontVariant: ['tabular-nums'],
  },
});
