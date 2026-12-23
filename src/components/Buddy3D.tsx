import * as Haptics from 'expo-haptics';
import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import * as THREE from 'three';

import {
  buildProceduralMesh,
  type ProceduralBuddyBuild,
} from '@/characters/buildProceduralMesh';
import {
  getCharacterConfig,
  type BuddyAnimState,
  type BuddyHitZone,
  type CharacterId,
  type CoreAnimState,
} from '@/characters/characterConfig';
import { useAnimations, useFrame, useGLTF, useThree } from '@/components/r3f';
import type { BuddyLoadout } from '@/constants/wardrobe';
import { useProceduralAnimation } from '@/hooks/useProceduralAnimation';
import { resolveModelUri } from '@/three/modelSource';

export type TapRequest = {
  ndcX: number;
  ndcY: number;
  seq: number;
};

export interface Buddy3DProps {
  characterId: CharacterId;
  animation: BuddyAnimState;
  onTap?: () => void;
  onZoneTap?: (zone: BuddyHitZone) => void;
  onAnimationEnd?: (endedState: BuddyAnimState) => void;
  calmFocus: boolean;
  scale?: number;
  speechPulse?: number;
  lowPoly?: boolean;
  auraColor?: string;
  equippedLoadout?: BuddyLoadout;
  tapRequest?: TapRequest | null;
}

export function isProcedural3DEnabled(): boolean {
  const envFlag = process.env.EXPO_PUBLIC_USE_PROCEDURAL;
  return (
    (typeof __DEV__ !== 'undefined' && __DEV__) ||
    envFlag === 'true' ||
    envFlag === '1'
  );
}

function resolveCoreClip(state: BuddyAnimState): CoreAnimState {
  if (state === 'idle' || state === 'tap_react' || state === 'hint' || state === 'victory' || state === 'sleepy_calm') {
    return state;
  }
  if (state === 'dance_spin') return 'victory';
  return 'tap_react';
}

function applyClipConfig(
  nextAction: THREE.AnimationAction,
  currentActionRef: { current: THREE.AnimationAction | null },
  loop: boolean,
  speed: number,
  calmFocus: boolean,
): void {
  const prev = currentActionRef.current;
  nextAction.reset();
  nextAction.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
  nextAction.clampWhenFinished = !loop;
  nextAction.setEffectiveTimeScale(speed * (calmFocus ? 0.5 : 1));
  if (prev && prev !== nextAction && prev.getMixer() === nextAction.getMixer()) {
    nextAction.crossFadeFrom(prev, 0.3, true).play();
  } else {
    nextAction.fadeIn(0.3).play();
  }
  currentActionRef.current = nextAction;
}

function findHitZone(obj: THREE.Object3D | null): BuddyHitZone | null {
  let curr: THREE.Object3D | null = obj;
  while (curr) {
    const z = curr.userData?.hitZone;
    if (z === 'head' || z === 'ears' || z === 'belly' || z === 'paws' || z === 'tail') {
      return z;
    }
    curr = curr.parent;
  }
  return null;
}

/**
 * Reliable multi-zone raycaster driven by normalized tap coordinates from BuddyCanvas's
 * PanResponder so body-part pokes work reliably on Android expo-gl alongside 360° drag.
 */
function TapRaycaster({
  target,
  tapRequest,
  calmFocus,
  onZoneTap,
  onTap,
}: {
  target: THREE.Object3D;
  tapRequest?: TapRequest | null;
  calmFocus: boolean;
  onZoneTap?: (zone: BuddyHitZone) => void;
  onTap?: () => void;
}) {
  const { camera } = useThree();
  const lastSeqRef = useRef(-1);
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const pointer = useMemo(() => new THREE.Vector2(), []);

  useEffect(() => {
    if (!tapRequest || tapRequest.seq === lastSeqRef.current) return;
    lastSeqRef.current = tapRequest.seq;

    pointer.set(tapRequest.ndcX, tapRequest.ndcY);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObject(target, true);
    if (hits.length > 0) {
      const zone = findHitZone(hits[0].object) ?? 'belly';
      if (!calmFocus) {
        void Haptics.selectionAsync().catch(() => {});
      }
      if (onZoneTap) onZoneTap(zone);
      else onTap?.();
    } else {
      onTap?.();
    }
  }, [tapRequest, camera, target, pointer, raycaster, calmFocus, onZoneTap, onTap]);

  return null;
}

function ProceduralBuddyInner({
  built,
  animation,
  onTap,
  onZoneTap,
  onAnimationEnd,
  calmFocus,
  scale = 1,
  speechPulse = 0,
  tapRequest,
}: Buddy3DProps & { built: ProceduralBuddyBuild }) {
  useProceduralAnimation(built.refs, animation, calmFocus, {
    speechPulse,
    onClipFinish: onAnimationEnd,
  });

  return (
    <group scale={scale * (1 + speechPulse * 0.03)}>
      <TapRaycaster
        target={built.group}
        tapRequest={tapRequest}
        calmFocus={calmFocus}
        onZoneTap={onZoneTap}
        onTap={onTap}
      />
      {/* eslint-disable-next-line react/no-unknown-property */}
      <primitive object={built.group} />
    </group>
  );
}

/**
 * Builds the procedural mesh inside an effect (and disposes it in the cleanup) so that
 * React strict-mode's mount → unmount → mount cycle never reuses a disposed build.
 */
function ProceduralBuddyModel(props: Buddy3DProps) {
  const { characterId, lowPoly = false, auraColor, equippedLoadout } = props;
  const hat = equippedLoadout?.hat ?? 'none';
  const outfit = equippedLoadout?.outfit ?? 'none';
  const aura = equippedLoadout?.aura ?? 'none';
  const theme = equippedLoadout?.theme ?? 'meadow';

  const buildKey = `${characterId}|${lowPoly ? 1 : 0}|${auraColor ?? ''}|${hat}|${outfit}|${aura}|${theme}`;
  const [builtEntry, setBuiltEntry] = useState<{ key: string; build: ProceduralBuddyBuild } | null>(
    null,
  );

  useEffect(() => {
    let cancelled = false;
    const next = buildProceduralMesh(characterId, {
      lowPoly,
      auraColor,
      equipped: { hat, outfit, aura, theme },
    });
    queueMicrotask(() => {
      if (!cancelled) {
        setBuiltEntry({ key: buildKey, build: next });
      }
    });
    return () => {
      cancelled = true;
      next.dispose();
    };
  }, [buildKey, characterId, lowPoly, auraColor, hat, outfit, aura, theme]);

  if (!builtEntry || builtEntry.key !== buildKey) return null;
  return <ProceduralBuddyInner {...props} built={builtEntry.build} />;
}

function GlbBuddyModel({
  modelUrl,
  characterId,
  animation,
  onTap,
  onZoneTap,
  onAnimationEnd,
  calmFocus,
  scale = 1,
  speechPulse = 0,
  tapRequest,
}: Buddy3DProps & { modelUrl: string | number }) {
  const config = getCharacterConfig(characterId);
  const groupRef = useRef<THREE.Group | null>(null);
  const url = resolveModelUri(modelUrl) ?? '';
  const gltf = useGLTF(url);
  const { actions, mixer } = useAnimations(gltf.animations, groupRef);
  const bobClockRef = useRef(0);
  const currentActionRef = useRef<THREE.AnimationAction | null>(null);

  useEffect(() => {
    const coreKey = resolveCoreClip(animation);
    const spec = config.animations[coreKey];
    const nextAction =
      actions[spec.clip] ??
      spec.aliases?.map((a) => actions[a]).find(Boolean) ??
      actions[coreKey] ??
      Object.values(actions)[0];
    if (!nextAction) return;

    applyClipConfig(nextAction, currentActionRef, spec.loop, spec.speed, calmFocus);

    const onFinished = (ev: { action: THREE.AnimationAction }) => {
      if (ev.action === nextAction && !spec.loop) {
        onAnimationEnd?.(animation);
      }
    };
    mixer.addEventListener('finished', onFinished);

    return () => {
      mixer.removeEventListener('finished', onFinished);
    };
  }, [actions, animation, calmFocus, config.animations, mixer, onAnimationEnd]);

  useFrame((_, rawDelta) => {
    if (!groupRef.current) return;
    bobClockRef.current += Math.min(rawDelta, 0.05) * (calmFocus ? 0.5 : 1);
    const bob = calmFocus ? 0 : Math.sin(bobClockRef.current * ((Math.PI * 2) / 2.8)) * 0.03;
    groupRef.current.position.y = bob;
    const s = scale * (1 + speechPulse * 0.03);
    groupRef.current.scale.setScalar(s);
  });

  return (
    <group ref={groupRef} scale={scale}>
      <TapRaycaster
        target={gltf.scene}
        tapRequest={tapRequest}
        calmFocus={calmFocus}
        onZoneTap={onZoneTap}
        onTap={onTap}
      />
      {/* eslint-disable-next-line react/no-unknown-property */}
      <primitive object={gltf.scene} />
    </group>
  );
}

/** Catches GLB load/parse failures (useGLTF throws) and renders the procedural buddy instead. */
class GlbBuddyModelWithFallback extends Component<
  Buddy3DProps & { modelUrl: string | number },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  componentDidCatch(error: Error): void {
    if (typeof __DEV__ !== 'undefined' && __DEV__) {
      console.warn('[Buddy3D] GLB failed to load, using procedural fallback:', error.message);
    }
  }

  render(): ReactNode {
    if (this.state.failed) {
      const { modelUrl: _modelUrl, ...rest } = this.props;
      void _modelUrl;
      return <ProceduralBuddyModel {...rest} />;
    }
    return <GlbBuddyModel {...this.props} />;
  }
}

/**
 * Unified 3D buddy renderer:
 * - Uses useGLTF (with procedural fallback on load failure) when config.modelUrl is a non-empty
 *   string URI or a bundled asset module id.
 * - Uses sculpted Talking-Tom procedural meshes when modelUrl is null & procedural enabled.
 */
export function Buddy3D(props: Buddy3DProps) {
  const config = getCharacterConfig(props.characterId);
  const { modelUrl } = config;
  if (typeof modelUrl === 'number' || (typeof modelUrl === 'string' && modelUrl.length > 0)) {
    return <GlbBuddyModelWithFallback key={String(modelUrl)} {...props} modelUrl={modelUrl} />;
  }
  if (!isProcedural3DEnabled()) {
    return null;
  }
  return <ProceduralBuddyModel {...props} />;
}
