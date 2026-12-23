import { useImperativeHandle, useRef, useState, type RefObject } from 'react';
import {
  type GestureResponderEvent,
  type LayoutChangeEvent,
  StyleSheet,
  View,
} from 'react-native';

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

/**
 * Lightweight SVG static-web fallback for jignyakids.com (no CanvasKit WASM required).
 * Tracks strokes in a ref so release never reads stale state and renders O(1) polyline DOM nodes.
 */
export function TracingCanvas({
  ref,
  glyph,
  onStrokeComplete,
}: TracingCanvasProps) {
  const calmFocusMode = useAppStore((s) => s.calmFocusMode);
  const theme = getThemePalette(calmFocusMode);

  const [size, setSize] = useState({ width: 320, height: 320 });
  const [strokes, setStrokes] = useState<TracingPoint[][]>([]);
  const strokesRef = useRef<TracingPoint[][]>([]);
  const activeRef = useRef<TracingPoint[]>([]);

  useImperativeHandle(ref, () => ({
    undo: () => {
      if (strokesRef.current.length === 0) return;
      strokesRef.current = strokesRef.current.slice(0, -1);
      setStrokes(strokesRef.current);
      onStrokeComplete(
        strokesRef.current.flat(),
        size.width,
        size.height,
        strokesRef.current.length,
      );
    },
  }));

  const handleLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    if (width > 0 && height > 0) setSize({ width, height });
  };

  const handleGrant = (e: GestureResponderEvent) => {
    const { locationX: x, locationY: y } = e.nativeEvent;
    activeRef.current = [{ x, y }];
    setStrokes([...strokesRef.current, activeRef.current]);
  };

  const handleMove = (e: GestureResponderEvent) => {
    const { locationX: x, locationY: y } = e.nativeEvent;
    const prev = activeRef.current[activeRef.current.length - 1];
    if (prev && Math.hypot(x - prev.x, y - prev.y) < 4) return;
    activeRef.current = [...activeRef.current, { x, y }];
    setStrokes([...strokesRef.current, activeRef.current]);
  };

  const handleRelease = () => {
    if (activeRef.current.length > 0) {
      strokesRef.current = [...strokesRef.current, activeRef.current];
      activeRef.current = [];
      setStrokes(strokesRef.current);
    }
    onStrokeComplete(
      strokesRef.current.flat(),
      size.width,
      size.height,
      strokesRef.current.length,
    );
  };

  const activeGuideIdx = Math.min(strokes.length, glyph.strokes.length - 1);
  const startDot = glyph.strokes[activeGuideIdx]?.[0];

  return (
    <View
      onLayout={handleLayout}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderGrant={handleGrant}
      onResponderMove={handleMove}
      onResponderRelease={handleRelease}
      style={[
        styles.canvasBox,
        { backgroundColor: theme.surface, borderColor: theme.borderSubtle },
      ]}
    >
      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${size.width} ${size.height}`}
        style={{ display: 'block', touchAction: 'none' }}
      >
        {glyph.strokes.map((stroke, idx) => (
          <polyline
            key={`g-${idx}`}
            fill="none"
            stroke={theme.guideStroke}
            strokeWidth={8}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="1 18"
            points={stroke.map((pt) => `${pt.x * size.width},${pt.y * size.height}`).join(' ')}
          />
        ))}
        {startDot ? (
          <circle
            cx={startDot.x * size.width}
            cy={startDot.y * size.height}
            r={12}
            fill={theme.primary}
            stroke={theme.primaryLip}
            strokeWidth={3}
          />
        ) : null}
        {strokes.map((stroke, idx) => (
          <polyline
            key={`u-${idx}`}
            fill="none"
            stroke={theme.magic}
            strokeWidth={20}
            strokeLinecap="round"
            strokeLinejoin="round"
            points={stroke.map((pt) => `${pt.x},${pt.y}`).join(' ')}
          />
        ))}
      </svg>
    </View>
  );
}

const styles = StyleSheet.create({
  canvasBox: {
    width: '100%',
    aspectRatio: 1,
    maxHeight: 340,
    borderRadius: radius.xl,
    borderWidth: 3,
    overflow: 'hidden',
    position: 'relative',
  },
});
