import {
  Component,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
  type ReactNode,
} from 'react';
import {
  ActivityIndicator,
  AppState,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
  type GestureResponderHandlers,
  type LayoutChangeEvent,
} from 'react-native';
import type * as THREE from 'three';

import {
  getCharacterConfig,
  type BuddyAnimState,
  type BuddyHitZone,
  type CharacterId,
} from '@/characters/characterConfig';
import { applyStudioEnvironment } from '@/characters/studioEnvironment';
import { AppIcon } from '@/components/app-icon';
import { Buddy3D, isProcedural3DEnabled, type TapRequest } from '@/components/Buddy3D';
import { BuddyLottieFallback } from '@/components/BuddyLottieFallback';
import { Canvas, useFrame, useThree } from '@/components/r3f';
import type { BuddyLoadout } from '@/constants/wardrobe';
import { useAppStore } from '@/store/useAppStore';
import { buddyClayColors } from '@/theme/buddyColors';
import { getThemePalette, radius, typography } from '@/theme/tokens';
import { getDevicePerformanceTier } from '@/utils/deviceTier';

export interface BuddyCanvasProps {
  characterId: CharacterId;
  animation: BuddyAnimState;
  calmFocus?: boolean;
  onTap?: () => void;
  onZoneTap?: (zone: BuddyHitZone) => void;
  onAnimationEnd?: (endedState: BuddyAnimState) => void;
  speechPulse?: number;
  paused?: boolean;
  height?: number;
  auraColor?: string;
  equippedLoadout?: BuddyLoadout;
  /** Optional external orbit yaw preset (radians) e.g. 0 = front, PI/2 = side, PI = back. */
  presetYaw?: number | null;
  presetSeq?: number;
  /** Cozy starry night lighting & Zzz dream ambience for Nap Mode. */
  napMode?: boolean;
  /** Whether this canvas is currently expanded inside Full-Screen Playroom mode. */
  isFullscreen?: boolean;
  /** Callback to toggle Full-Screen Playroom mode; renders header pill when supplied. */
  onToggleFullscreen?: () => void;
  /** Notifies parent ScrollView to pause vertical scrolling while user drags the 3D stage. */
  onInteractionChange?: (active: boolean) => void;
  /** Optional stage backdrop colour (e.g. an equipped theme item). Nap Mode night colour still wins. */
  stageBackgroundColor?: string;
}

type OrbitState = {
  yaw: number;
  pitch: number;
  velocityYaw: number;
  zoom: number;
  targetYaw: number | null;
};

function OrbitRig({
  orbitRef,
  radiusBase,
  children,
}: {
  orbitRef: MutableRefObject<OrbitState>;
  radiusBase: number;
  children: ReactNode;
}) {
  const { camera } = useThree();
  const turntablesRef = useRef<THREE.Group | null>(null);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const o = orbitRef.current;

    if (o.targetYaw !== null) {
      const diff = o.targetYaw - o.yaw;
      if (Math.abs(diff) < 0.01) {
        o.yaw = o.targetYaw;
        o.targetYaw = null;
      } else {
        o.yaw += diff * Math.min(1, dt * 8);
      }
      o.velocityYaw = 0;
    } else if (Math.abs(o.velocityYaw) > 0.002) {
      o.yaw += o.velocityYaw * dt;
      o.velocityYaw *= Math.pow(0.06, dt);
    }

    if (turntablesRef.current) {
      turntablesRef.current.rotation.y = o.yaw;
    }

    // Orbit camera pitch & zoom smoothly around buddy chest/face center.
    const dist = (radiusBase * 1.12) / o.zoom;
    const targetY = 0.08;
    const camY = Math.max(0.15, targetY + 0.35 + Math.sin(o.pitch) * dist * 0.85);
    const camZ = Math.cos(o.pitch) * dist;
    camera.position.set(0, camY, camZ);
    camera.lookAt(0, targetY, 0);
  });

  return (
    /* eslint-disable-next-line react/no-unknown-property */
    <group ref={turntablesRef} position={[0, -1.04, 0]}>
      {children}
    </group>
  );
}

type GestureStateLocal = {
  lastDx: number;
  lastDy: number;
  movedDist: number;
  /** Distance accumulated since the last pet trigger (pet mode only). */
  movedDistSinceLastPet: number;
  lastPinchDist: number | null;
  lastMoveTime: number;
};

function createOrbitPanHandlers(deps: {
  orbitRef: MutableRefObject<OrbitState>;
  gestureRef: MutableRefObject<GestureStateLocal>;
  layoutRef: MutableRefObject<{ width: number; height: number }>;
  petModeRef: MutableRefObject<boolean>;
  petCooldownRef: MutableRefObject<number>;
  tapSeqRef: MutableRefObject<number>;
  onInteractionChangeRef: MutableRefObject<((active: boolean) => void) | undefined>;
  onZoneTapRef: MutableRefObject<((zone: BuddyHitZone) => void) | undefined>;
  onTapRef: MutableRefObject<(() => void) | undefined>;
  setTapRequest: (req: TapRequest) => void;
}): GestureResponderHandlers {
  return PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onStartShouldSetPanResponderCapture: () => false,
    onMoveShouldSetPanResponder: (_, gs) => Math.abs(gs.dx) > 2 || Math.abs(gs.dy) > 2,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: () => {
      const g = deps.gestureRef.current;
      g.lastDx = 0;
      g.lastDy = 0;
      g.movedDist = 0;
      g.movedDistSinceLastPet = 0;
      g.lastPinchDist = null;
      g.lastMoveTime = Date.now();
      deps.orbitRef.current.velocityYaw = 0;
      deps.orbitRef.current.targetYaw = null;
      deps.onInteractionChangeRef.current?.(true);
    },
    onPanResponderMove: (evt, gs) => {
      const g = deps.gestureRef.current;
      const o = deps.orbitRef.current;
      const touches = evt.nativeEvent.touches;
      if (touches && touches.length >= 2) {
        const dx = touches[0].pageX - touches[1].pageX;
        const dy = touches[0].pageY - touches[1].pageY;
        const dist = Math.hypot(dx, dy);
        if (g.lastPinchDist !== null) {
          o.zoom = Math.max(0.82, Math.min(1.32, o.zoom + (dist - g.lastPinchDist) * 0.004));
        }
        g.lastPinchDist = dist;
        g.movedDist = 99;
        return;
      }
      g.lastPinchDist = null;

      const stepX = gs.dx - g.lastDx;
      const stepY = gs.dy - g.lastDy;
      g.lastDx = gs.dx;
      g.lastDy = gs.dy;
      const stepDist = Math.hypot(stepX, stepY);
      g.movedDist += stepDist;

      const now = Date.now();
      const dtSec = Math.max(0.008, (now - g.lastMoveTime) / 1000);
      g.lastMoveTime = now;

      if (deps.petModeRef.current) {
        g.movedDistSinceLastPet += stepDist;
        if (now - deps.petCooldownRef.current > 1200 && g.movedDistSinceLastPet > 12) {
          deps.petCooldownRef.current = now;
          g.movedDistSinceLastPet = 0;
          if (deps.onZoneTapRef.current) deps.onZoneTapRef.current('head');
          else deps.onTapRef.current?.();
        }
        return;
      }

      const dYaw = stepX * 0.014;
      o.yaw += dYaw;
      o.velocityYaw = Math.max(-9, Math.min(9, dYaw / dtSec));
      o.pitch = Math.max(-0.08, Math.min(0.45, o.pitch + stepY * 0.006));
    },
    onPanResponderRelease: (evt) => {
      deps.onInteractionChangeRef.current?.(false);
      deps.gestureRef.current.lastPinchDist = null;
      deps.gestureRef.current.movedDistSinceLastPet = 0;

      if (deps.gestureRef.current.movedDist < 12) {
        const { locationX, locationY } = evt.nativeEvent;
        const w = Math.max(1, deps.layoutRef.current.width);
        const h = Math.max(1, deps.layoutRef.current.height);
        const ndcX = (locationX / w) * 2 - 1;
        const ndcY = -(locationY / h) * 2 + 1;
        deps.tapSeqRef.current += 1;
        deps.setTapRequest({ ndcX, ndcY, seq: deps.tapSeqRef.current });
      }
    },
    onPanResponderTerminate: () => {
      deps.onInteractionChangeRef.current?.(false);
      deps.gestureRef.current.lastPinchDist = null;
      deps.gestureRef.current.movedDistSinceLastPet = 0;
    },
  }).panHandlers;
}

class CanvasErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

/**
 * Talking-Tom-grade 3D Buddy Viewport with:
 * - Studio IBL PBR lighting (RoomEnvironment + ACESFilmicToneMapping)
 * - Unlimited 360° finger-drag rotation with smooth inertia coasting
 * - Vertical tilt (-0.08..+0.45 rad) & 2-finger pinch zoom (0.82..1.32×)
 * - Reliable tap raycasting for multi-zone reactions (head/ears/belly/paws/tail)
 * - Optional Pet Mode toggle for continuous gentle stroking
 *
 * STRICT MOUNT GUARD: Imported ONLY in src/app/(tabs)/pet-room.tsx and
 * src/app/(dev)/character-showcase.tsx (enforced by __tests__/characters.test.ts).
 */
export function BuddyCanvas({
  characterId,
  animation,
  calmFocus,
  onTap,
  onZoneTap,
  onAnimationEnd,
  speechPulse = 0,
  paused = false,
  height = 330,
  auraColor,
  equippedLoadout,
  presetYaw,
  presetSeq = 0,
  napMode = false,
  isFullscreen = false,
  onToggleFullscreen,
  onInteractionChange,
  stageBackgroundColor,
}: BuddyCanvasProps) {
  const storeCalm = useAppStore((s) => s.calmFocusMode);
  const effectiveCalm = calmFocus ?? storeCalm;
  const theme = getThemePalette(effectiveCalm);
  const config = getCharacterConfig(characterId);
  const tier = useMemo(() => getDevicePerformanceTier(), []);
  const [appActive, setAppActive] = useState(AppState.currentState === 'active');
  const [petMode, setPetMode] = useState(false);
  const [tapRequest, setTapRequest] = useState<TapRequest | null>(null);

  const layoutRef = useRef({ width: 320, height });
  const envDisposeRef = useRef<(() => void) | null>(null);
  const tapSeqRef = useRef(0);
  const petCooldownRef = useRef(0);
  const petModeRef = useRef(petMode);
  const onInteractionChangeRef = useRef(onInteractionChange);
  const onZoneTapRef = useRef(onZoneTap);
  const onTapRef = useRef(onTap);

  const orbitRef = useRef<OrbitState>({
    yaw: 0,
    pitch: 0.08,
    velocityYaw: 0,
    zoom: 1.0,
    targetYaw: null,
  });

  const gestureRef = useRef({
    lastDx: 0,
    lastDy: 0,
    movedDist: 0,
    movedDistSinceLastPet: 0,
    lastPinchDist: null as number | null,
    lastMoveTime: 0,
  });

  useEffect(() => {
    petModeRef.current = petMode;
    onInteractionChangeRef.current = onInteractionChange;
    onZoneTapRef.current = onZoneTap;
    onTapRef.current = onTap;
  }, [petMode, onInteractionChange, onZoneTap, onTap]);

  useEffect(() => {
    if (presetYaw !== null && presetYaw !== undefined) {
      orbitRef.current.targetYaw = presetYaw;
      orbitRef.current.pitch = 0.08;
    }
  }, [presetYaw, presetSeq]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      setAppActive(state === 'active');
    });
    return () => {
      sub.remove();
      envDisposeRef.current?.();
      envDisposeRef.current = null;
    };
  }, []);

  // Built synchronously so the very first frame already has touch handlers.
  // Refs are only passed (never read) during render.
  const panHandlers = useMemo<GestureResponderHandlers>(
    () =>
      // eslint-disable-next-line react-hooks/refs -- PanResponder only captures refs for touch event callbacks; no ref.current is read during render.
      createOrbitPanHandlers({
        orbitRef,
        gestureRef,
        layoutRef,
        petModeRef,
        petCooldownRef,
        tapSeqRef,
        onInteractionChangeRef,
        onZoneTapRef,
        onTapRef,
        setTapRequest,
      }),
    [],
  );

  const handleLayout = (ev: LayoutChangeEvent) => {
    const { width, height: h } = ev.nativeEvent.layout;
    layoutRef.current = { width, height: h };
  };

  const handleQuickSpin = () => {
    orbitRef.current.targetYaw = orbitRef.current.yaw + Math.PI * 2;
    orbitRef.current.pitch = 0.08;
    orbitRef.current.zoom = 1.0;
  };

  const fallback = (
    <View style={[styles.center, { height }]}>
      <BuddyLottieFallback
        characterId={characterId}
        animation={animation}
        calmFocus={effectiveCalm}
        size={Math.min(180, height - 48)}
        onTap={onTap}
      />
    </View>
  );

  if (config.modelUrl == null && !isProcedural3DEnabled()) {
    return fallback;
  }

  const stageBgColor = napMode
    ? buddyClayColors.stage.napNightTop
    : (stageBackgroundColor ??
      (effectiveCalm ? buddyClayColors.stage.calmBg : buddyClayColors.stage.sunnyTop));

  const floorBgColor = napMode
    ? buddyClayColors.stage.napNightFloor
    : buddyClayColors.stage.sunnyFloor;

  return (
    <View
      onLayout={handleLayout}
      style={[
        styles.wrap,
        {
          height,
          backgroundColor: stageBgColor,
        },
      ]}
      accessibilityLabel={`${config.name} interactive 3D stage. Drag to spin 360 degrees or tap to play.`}
    >
      {/* Subtle sunlit studio floor band (or cozy moonlit floor in Nap Mode) */}
      {!effectiveCalm || napMode ? (
        <View
          pointerEvents="none"
          style={[
            styles.floorBand,
            { backgroundColor: floorBgColor },
          ]}
        />
      ) : null}

      {/* Twinkling star dots behind the buddy during Nap Mode */}
      {napMode ? (
        <View pointerEvents="none" style={styles.starLayer}>
          {[
            { top: '14%', left: '12%', size: 5, color: buddyClayColors.stage.napMoonGold },
            { top: '22%', left: '24%', size: 3.5, color: buddyClayColors.stage.napBubbleLavender },
            { top: '16%', left: '72%', size: 4, color: buddyClayColors.stage.napBubbleLavender },
            { top: '26%', left: '84%', size: 5.5, color: buddyClayColors.stage.napMoonGold },
            { top: '34%', left: '15%', size: 3.5, color: buddyClayColors.stage.napMoonGold },
            { top: '12%', left: '54%', size: 3, color: buddyClayColors.pureWhite },
            { top: '38%', left: '79%', size: 3.5, color: buddyClayColors.pureWhite },
          ].map((star, idx) => (
            <View
              key={idx}
              style={[
                styles.starDot,
                {
                  top: star.top as `${number}%`,
                  left: star.left as `${number}%`,
                  width: star.size,
                  height: star.size,
                  borderRadius: star.size / 2,
                  backgroundColor: star.color,
                },
              ]}
            />
          ))}
        </View>
      ) : null}

      <View style={styles.touchLayer} {...panHandlers}>
        <CanvasErrorBoundary fallback={fallback}>
          <Suspense
            fallback={
              <View style={[styles.center, { height }]}>
                <View
                  style={[
                    styles.pawLoader,
                    { backgroundColor: theme.primarySoft, borderColor: theme.primaryLip },
                  ]}
                >
                  <AppIcon name="pets" size={28} color={theme.primaryTextOnLight} />
                  <ActivityIndicator size="small" color={theme.primaryLip} />
                </View>
              </View>
            }
          >
            <Canvas
              shadows={tier.shadows && !effectiveCalm}
              frameloop={paused || !appActive ? 'demand' : 'always'}
              camera={{
                position: [0, 0.45, config.cameraOrbitRadius * 1.12],
                fov: 38,
                near: 0.1,
                far: 40,
              }}
              gl={{ antialias: tier.tier !== 'low', alpha: true }}
              onCreated={({ camera, gl, scene }) => {
                // Keep native expo-gl drawingBuffer sizing untouched (dp setPixelRatio shrinks viewport).
                if (process.env.EXPO_OS === 'web') {
                  gl.setPixelRatio(tier.dpr);
                }
                envDisposeRef.current?.();
                envDisposeRef.current = applyStudioEnvironment(gl, scene);
                camera.lookAt(0, 0.08, 0);
              }}
              style={styles.canvas}
            >
              {/* eslint-disable react/no-unknown-property */}
              <hemisphereLight
                args={[
                  napMode ? buddyClayColors.stage.napBubbleLavender : buddyClayColors.pureWhite,
                  napMode ? buddyClayColors.stage.napNightFloor : buddyClayColors.stage.sunnyFloor,
                  napMode ? 0.24 : effectiveCalm ? 0.52 : 0.38,
                ]}
              />
              <ambientLight intensity={napMode ? 0.12 : effectiveCalm ? 0.24 : 0.14} />
              <directionalLight
                position={[3.8, 5.8, 4.5]}
                intensity={napMode ? 0.55 : effectiveCalm ? 0.85 : 1.08}
                castShadow={tier.shadows && !effectiveCalm && !napMode}
              />
              <directionalLight
                position={[-3.2, 3.0, -3.5]}
                intensity={napMode ? 0.42 : 0.55}
                color={napMode ? buddyClayColors.stage.napMoonGold : buddyClayColors.stage.sunnyTop}
              />
              <OrbitRig orbitRef={orbitRef} radiusBase={config.cameraOrbitRadius}>
                <Buddy3D
                  characterId={characterId}
                  animation={animation}
                  onTap={onTap}
                  onZoneTap={onZoneTap}
                  onAnimationEnd={onAnimationEnd}
                  calmFocus={effectiveCalm}
                  speechPulse={speechPulse}
                  lowPoly={tier.lowPoly}
                  auraColor={auraColor}
                  equippedLoadout={equippedLoadout}
                  tapRequest={tapRequest}
                />
              </OrbitRig>
              {/* eslint-enable react/no-unknown-property */}
            </Canvas>
          </Suspense>
        </CanvasErrorBoundary>
      </View>

      {/* Child-friendly floating 360° & Pet-Mode corner pills */}
      <View pointerEvents="box-none" style={styles.hudTop}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Spin buddy 360 degrees"
          onPress={handleQuickSpin}
          style={[
            styles.hudPill,
            { backgroundColor: theme.surface, borderColor: theme.borderSubtle },
          ]}
        >
          <AppIcon name="refresh" size={16} color={theme.skyTextOnLight} />
          <Text style={[typography.caption, { color: theme.text }]}>360°</Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={petMode ? 'Switch to 360 spin mode' : 'Switch to gentle petting mode'}
          onPress={() => setPetMode((v) => !v)}
          style={[
            styles.hudPill,
            {
              backgroundColor: petMode ? theme.playSoft : theme.surface,
              borderColor: petMode ? theme.play : theme.borderSubtle,
            },
          ]}
        >
          <AppIcon
            name={petMode ? 'heart' : 'sparkle'}
            size={16}
            color={petMode ? theme.playTextOnLight : theme.textMuted}
          />
          <Text style={[typography.caption, { color: petMode ? theme.playSoftText : theme.text }]}>
            {petMode ? 'Pet Mode' : 'Spin Mode'}
          </Text>
        </Pressable>
      </View>

      {napMode || (onToggleFullscreen && !isFullscreen) ? (
        <View pointerEvents="box-none" style={styles.hudBottom}>
          {napMode ? (
            <View
              pointerEvents="none"
              style={[
                styles.napBadge,
                {
                  backgroundColor: buddyClayColors.stage.napNightFloor,
                  borderColor: buddyClayColors.stage.napBubbleLavender,
                },
              ]}
            >
              <AppIcon name="moon" size={14} color={buddyClayColors.stage.napMoonGold} />
              <Text
                style={[
                  typography.caption,
                  { color: buddyClayColors.stage.napMoonGold },
                ]}
              >
                Zzz… Cozy Nap
              </Text>
            </View>
          ) : (
            <View />
          )}

          {onToggleFullscreen && !isFullscreen ? (
            <Pressable
              testID="buddy-fullscreen-toggle-btn"
              accessibilityRole="button"
              accessibilityLabel="Open full screen playroom"
              onPress={onToggleFullscreen}
              style={[
                styles.hudPill,
                styles.hudPillTall,
                { backgroundColor: theme.surface, borderColor: theme.borderSubtle },
              ]}
            >
              <AppIcon name="fullscreen" size={18} color={theme.text} />
              <Text style={[typography.caption, { color: theme.text }]}>Full Screen</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    position: 'relative',
    overflow: 'hidden',
  },
  floorBand: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '32%',
    borderTopLeftRadius: 999,
    borderTopRightRadius: 999,
    transform: [{ scaleX: 1.5 }],
  },
  touchLayer: {
    ...StyleSheet.absoluteFill,
  },
  canvas: {
    flex: 1,
  },
  center: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pawLoader: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  hudTop: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
  },
  hudBottom: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
  },
  hudPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radius.full,
    borderWidth: 1.5,
  },
  hudPillTall: {
    minHeight: 40,
  },
  starLayer: {
    ...StyleSheet.absoluteFill,
  },
  starDot: {
    position: 'absolute',
    opacity: 0.9,
  },
  napBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radius.full,
    borderWidth: 1.5,
  },
});
