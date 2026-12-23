import * as Haptics from 'expo-haptics';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  getCharacterConfig,
  type BuddyAnimState,
  type BuddyHitZone,
  type CharacterId,
} from '@/characters/characterConfig';
import { BuddyLottieFallback } from '@/components/BuddyLottieFallback';
import { speakPrompt, stopSpeech } from '@/services/audio';
import { useAppStore } from '@/store/useAppStore';
import {
  getDyslexiaTextStyle,
  getThemePalette,
  radius,
  spacing,
  typography,
} from '@/theme/tokens';

export type BuddyStageContext =
  | 'onboarding'
  | 'lesson'
  | 'victory'
  | 'bedtime'
  | 'freeplay';

export type BuddyStageRenderProps = {
  animation: BuddyAnimState;
  calmFocus: boolean;
  speechPulse: number;
  onTap: () => void;
  onZoneTap: (zone: BuddyHitZone) => void;
  onAnimationEnd: (endedState?: BuddyAnimState) => void;
};

export interface BuddyStageProps {
  characterId: CharacterId;
  animation: BuddyAnimState;
  context?: BuddyStageContext;
  line?: string;
  hintTriggered?: boolean;
  calmFocus?: boolean;
  onCare?: () => void;
  onTap?: () => void;
  onPlayAnimation?: (next: BuddyAnimState) => void;
  onAnimationEnd?: (endedState?: BuddyAnimState) => void;
  onComplete?: () => void;
  /**
   * Optional 3D renderer slot supplied ONLY by pet-room.tsx or character-showcase.tsx.
   * NOTE: When render3D is provided, BuddyStage does NOT wrap it in an outer Pressable
   * so 360° touch-drag orbit, pinch zoom, and exact body-zone raycasting work unimpeded!
   */
  render3D?: (props: BuddyStageRenderProps) => ReactNode;
}

const ZONE_ANIM: Record<BuddyHitZone, BuddyAnimState> = {
  head: 'head_pat',
  ears: 'ear_wiggle',
  belly: 'belly_tickle',
  paws: 'foot_hop',
  tail: 'tail_wag',
};

/**
 * High-level interactive buddy stage orchestrating Talking-Tom body-zone reactions,
 * TTS captions, word-boundary lip-sync pulses, and seamless 360° 3D touch passthrough.
 */
export function BuddyStage({
  characterId,
  animation,
  context = 'freeplay',
  line,
  hintTriggered = false,
  calmFocus,
  onCare,
  onTap,
  onPlayAnimation,
  onAnimationEnd,
  onComplete,
  render3D,
}: BuddyStageProps) {
  const storeCalm = useAppStore((s) => s.calmFocusMode);
  const soundEnabled = useAppStore((s) => s.soundEnabled);
  const gentleVoicePacing = useAppStore((s) => s.gentleVoicePacing);
  const dyslexiaSpacing = useAppStore((s) => s.dyslexiaSpacing);
  const ageBand = useAppStore((s) => s.activeChildAgeBand);
  const effectiveCalm = calmFocus ?? storeCalm;
  const theme = getThemePalette(effectiveCalm);
  const config = getCharacterConfig(characterId);
  const greetingText =
    ageBand === '2.5-4' ? config.voice.greetingShort : config.voice.greeting;

  const [pulseTick, setPulseTick] = useState(0);
  const [speechPulse, setSpeechPulse] = useState(0);
  const [captionState, setCaptionState] = useState<{
    forChar: CharacterId;
    forLine: string | undefined;
    text: string;
  } | null>(null);

  const activeCaption =
    captionState &&
    captionState.forChar === characterId &&
    captionState.forLine === line
      ? captionState.text
      : (line ?? null);

  useEffect(() => {
    if (pulseTick === 0) return;
    const id = setTimeout(() => setSpeechPulse(0), 170);
    return () => clearTimeout(id);
  }, [pulseTick]);

  useEffect(() => {
    if (context === 'onboarding') onPlayAnimation?.('tap_react');
    else if (context === 'victory') onPlayAnimation?.('victory');
    else if (context === 'bedtime') onPlayAnimation?.('sleepy_calm');
    else if (context === 'lesson' && hintTriggered) onPlayAnimation?.('hint');
  }, [context, hintTriggered, onPlayAnimation]);

  useEffect(() => {
    if (!line) return;
    const rateMultiplier = effectiveCalm || gentleVoicePacing ? 0.85 : 1.0;
    void speakPrompt(line, {
      language: 'en',
      soundEnabled,
      rate: config.voice.ttsRate * rateMultiplier,
      pitch: config.voice.ttsPitch,
      onBoundaryChar: () => {
        setSpeechPulse(1);
        setPulseTick((n) => n + 1);
      },
      onDone: () => {
        setSpeechPulse(0);
        onComplete?.();
      },
      onStopped: () => setSpeechPulse(0),
      onError: () => setSpeechPulse(0),
    });
  }, [
    line,
    effectiveCalm,
    gentleVoicePacing,
    soundEnabled,
    config.voice.ttsRate,
    config.voice.ttsPitch,
    onComplete,
  ]);

  useEffect(() => {
    return () => {
      void stopSpeech();
    };
  }, []);

  const speakLine = (text: string) => {
    const rateMultiplier = effectiveCalm || gentleVoicePacing ? 0.85 : 1.0;
    void speakPrompt(text, {
      language: 'en',
      soundEnabled,
      rate: config.voice.ttsRate * rateMultiplier,
      pitch: config.voice.ttsPitch,
      onBoundaryChar: () => {
        setSpeechPulse(1);
        setPulseTick((n) => n + 1);
      },
      onDone: () => setSpeechPulse(0),
      onStopped: () => setSpeechPulse(0),
      onError: () => setSpeechPulse(0),
    });
  };

  const handleTap = () => {
    if (!effectiveCalm) {
      void Haptics.selectionAsync().catch(() => {});
    }
    onPlayAnimation?.('tap_react');
    setCaptionState({
      forChar: characterId,
      forLine: line,
      text: greetingText,
    });
    speakLine(greetingText);
    onTap?.();
  };

  const handleZoneTap = (zone: BuddyHitZone) => {
    if (!effectiveCalm) {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    onPlayAnimation?.(ZONE_ANIM[zone]);
    const zoneText = config.voice.zoneLines[zone];
    setCaptionState({
      forChar: characterId,
      forLine: line,
      text: zoneText,
    });
    speakLine(zoneText);
    if (zone === 'head') onCare?.();
  };

  return (
    <View style={styles.root}>
      {render3D ? (
        <View style={styles.stageBox}>
          {render3D({
            animation,
            calmFocus: effectiveCalm,
            speechPulse,
            onTap: handleTap,
            onZoneTap: handleZoneTap,
            onAnimationEnd: (ended) => onAnimationEnd?.(ended),
          })}
        </View>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${config.name} the ${config.species}. Tap to play and hear a greeting.`}
          onPress={handleTap}
          style={styles.stageTap}
        >
          <BuddyLottieFallback
            characterId={characterId}
            animation={animation}
            calmFocus={effectiveCalm}
            size={156}
            onTap={handleTap}
          />
        </Pressable>
      )}

      {activeCaption ? (
        <View
          style={[
            styles.captionBubble,
            {
              backgroundColor: theme.surface,
              borderColor: theme.borderSubtle,
            },
          ]}
        >
          <Text
            style={[
              typography.bodyBold,
              getDyslexiaTextStyle(dyslexiaSpacing, 20),
              styles.captionText,
              { color: theme.text },
            ]}
          >
            {activeCaption}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    width: '100%',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  stageBox: {
    width: '100%',
  },
  stageTap: {
    width: '100%',
    minWidth: 88,
    minHeight: 88,
    alignItems: 'center',
    justifyContent: 'center',
  },
  captionBubble: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.xs,
    maxWidth: 330,
    borderRadius: radius.lg,
    borderWidth: 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
  },
  captionText: {
    textAlign: 'center',
  },
});
