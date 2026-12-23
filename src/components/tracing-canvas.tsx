import {
  Canvas,
  Circle,
  DashPathEffect,
  Path,
  Skia,
  type SkPath,
} from '@shopify/react-native-skia';
import {
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from 'react';
import { type LayoutChangeEvent, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import type { TracingGlyph, TracingPoint } from '@/engine/puzzleGenerator';
import { useAppStore } from '@/store/useAppStore';
import { getThemePalette, radius } from '@/theme/tokens';

export type TracingCanvasHandle = {
  undo: () => void;
};

export type TracingCanvasProps = {
  ref?: RefObject<TracingCanvasHandle | null>;
  glyph: TracingGlyph;
  onStrokeComplete: (
    points: TracingPoint[],
    width: number,
    height: number,
    strokeCount: number,
  ) => void;
};

function buildGuidePath(
  glyph: TracingGlyph,
  width: number,
  height: number,
): SkPath {
  const builder = Skia.PathBuilder.Make();
  if (width <= 0 || height <= 0) return builder.build();

  for (const stroke of glyph.strokes) {
    if (stroke.length === 0) continue;
    builder.moveTo(stroke[0].x * width, stroke[0].y * height);
    for (let i = 1; i < stroke.length; i += 1) {
      builder.lineTo(stroke[i].x * width, stroke[i].y * height);
    }
  }
  return builder.build();
}

function buildStrokesPath(points: TracingPoint[][]): SkPath {
  const builder = Skia.PathBuilder.Make();
  for (const stroke of points) {
    if (stroke.length === 0) continue;
    builder.moveTo(stroke[0].x, stroke[0].y);
    for (let i = 1; i < stroke.length; i += 1) {
      builder.lineTo(stroke[i].x, stroke[i].y);
    }
  }
  return builder.build();
}

function buildSingleStrokePath(stroke: TracingPoint[]): SkPath {
  const builder = Skia.PathBuilder.Make();
  if (stroke.length > 0) {
    builder.moveTo(stroke[0].x, stroke[0].y);
    for (let i = 1; i < stroke.length; i += 1) {
      builder.lineTo(stroke[i].x, stroke[i].y);
    }
  }
  return builder.build();
}

/**
 * 60fps @shopify/react-native-skia Finger-Tracing Studio canvas (native iOS/Android).
 * - maxPointers: 1 prevents palm / two-finger jumps.
 * - Completed strokes are baked once into completedPath (no O(N^2) rebuilds).
 * - Previous SkPath instances are disposed on replacement and unmount.
 * - Highlights the current stroke start dot to teach stroke order.
 */
export function TracingCanvas({
  ref,
  glyph,
  onStrokeComplete,
}: TracingCanvasProps) {
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const theme = getThemePalette(calmFocusMode);

  const [size, setSize] = useState({ width: 320, height: 320 });
  const [strokeCount, setStrokeCount] = useState(0);
  const strokesRef = useRef<TracingPoint[][]>([]);
  const activeStrokeRef = useRef<TracingPoint[]>([]);
  const lastMoveTimeRef = useRef(0);

  const completedPath = useSharedValue<SkPath>(Skia.Path.Make());
  const activePath = useSharedValue<SkPath>(Skia.Path.Make());
  const lastCompletedRef = useRef<SkPath | null>(null);
  const lastActiveRef = useRef<SkPath | null>(null);

  const replaceCompleted = (next: SkPath) => {
    const prev = lastCompletedRef.current;
    lastCompletedRef.current = next;
    completedPath.set(next);
    if (prev && prev !== next) {
      setTimeout(() => {
        try {
          prev.dispose();
        } catch {
          // Ignore already disposed handles.
        }
      }, 32);
    }
  };

  const replaceActive = (next: SkPath) => {
    const prev = lastActiveRef.current;
    lastActiveRef.current = next;
    activePath.set(next);
    if (prev && prev !== next) {
      setTimeout(() => {
        try {
          prev.dispose();
        } catch {
          // Ignore already disposed handles.
        }
      }, 32);
    }
  };

  useImperativeHandle(ref, () => ({
    undo: () => {
      if (strokesRef.current.length === 0) return;
      strokesRef.current = strokesRef.current.slice(0, -1);
      const nextCount = strokesRef.current.length;
      setStrokeCount(nextCount);
      replaceCompleted(buildStrokesPath(strokesRef.current));
      replaceActive(Skia.Path.Make());
      onStrokeComplete(strokesRef.current.flat(), size.width, size.height, nextCount);
    },
  }));

  useEffect(() => {
    return () => {
      try {
        lastCompletedRef.current?.dispose();
        lastActiveRef.current?.dispose();
      } catch {
        // Ignore.
      }
    };
  }, []);

  const guidePath = useMemo(
    () => buildGuidePath(glyph, size.width, size.height),
    [glyph, size.width, size.height],
  );

  useEffect(() => {
    return () => {
      try {
        guidePath.dispose();
      } catch {
        // Ignore.
      }
    };
  }, [guidePath]);

  const handleLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    if (width > 0 && height > 0) {
      setSize({ width, height });
    }
  };

  const beginStroke = (x: number, y: number) => {
    activeStrokeRef.current = [{ x, y }];
    lastMoveTimeRef.current = Date.now();
    replaceActive(buildSingleStrokePath(activeStrokeRef.current));
  };

  const extendStroke = (x: number, y: number) => {
    const now = Date.now();
    if (now - lastMoveTimeRef.current < 14) return;
    const current = activeStrokeRef.current;
    const prev = current[current.length - 1];
    if (prev && Math.hypot(x - prev.x, y - prev.y) < 4) return;
    lastMoveTimeRef.current = now;
    current.push({ x, y });
    replaceActive(buildSingleStrokePath(current));
  };

  const finishStroke = () => {
    if (activeStrokeRef.current.length > 0) {
      strokesRef.current = [...strokesRef.current, activeStrokeRef.current];
      activeStrokeRef.current = [];
      replaceCompleted(buildStrokesPath(strokesRef.current));
      replaceActive(Skia.Path.Make());
    }
    const nextCount = strokesRef.current.length;
    setStrokeCount(nextCount);
    onStrokeComplete(strokesRef.current.flat(), size.width, size.height, nextCount);
  };

  const pan = usePanGesture({
    minDistance: 0,
    maxPointers: 1,
    onActivate: (e) => {
      scheduleOnRN(beginStroke, e.x, e.y);
    },
    onUpdate: (e) => {
      scheduleOnRN(extendStroke, e.x, e.y);
    },
    onDeactivate: () => {
      scheduleOnRN(finishStroke);
    },
  });

  const activeGuideIdx = Math.min(strokeCount, glyph.strokes.length - 1);
  const startDot = glyph.strokes[activeGuideIdx]?.[0];

  return (
    <GestureDetector gesture={pan}>
      <View
        onLayout={handleLayout}
        accessibilityLabel={`Finger tracing canvas for ${glyph.label}`}
        style={[
          styles.canvasBox,
          {
            backgroundColor: theme.surface,
            borderColor: theme.borderSubtle,
          },
        ]}
      >
        <Canvas style={StyleSheet.absoluteFill}>
          {/* Soft inner guide rail */}
          <Path
            path={guidePath}
            color={theme.sky}
            opacity={0.18}
            style="stroke"
            strokeWidth={36}
            strokeCap="round"
            strokeJoin="round"
          />

          {/* Smooth dotted guide line */}
          <Path
            path={guidePath}
            color={theme.guideStroke}
            style="stroke"
            strokeWidth={8}
            strokeCap="round"
            strokeJoin="round"
          >
            <DashPathEffect intervals={[1, 20]} />
          </Path>

          {/* Start-point order dot */}
          {startDot ? (
            <>
              <Circle
                cx={startDot.x * size.width}
                cy={startDot.y * size.height}
                r={18}
                color={theme.primary}
                opacity={0.45}
              />
              <Circle
                cx={startDot.x * size.width}
                cy={startDot.y * size.height}
                r={9}
                color={theme.primaryLip}
              />
            </>
          ) : null}

          {/* Completed strokes (immutable, built once per stroke) */}
          <Path
            path={completedPath}
            color={theme.magic}
            style="stroke"
            strokeWidth={20}
            strokeCap="round"
            strokeJoin="round"
          />

          {/* Active stroke being drawn */}
          <Path
            path={activePath}
            color={theme.magic}
            style="stroke"
            strokeWidth={20}
            strokeCap="round"
            strokeJoin="round"
          />
        </Canvas>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  canvasBox: {
    width: '100%',
    aspectRatio: 1,
    maxHeight: 340,
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    borderWidth: 3,
    overflow: 'hidden',
  },
});
