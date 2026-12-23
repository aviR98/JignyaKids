import { StyleSheet, View } from 'react-native';

import { AppIcon } from '@/components/app-icon';
import type { ShapeKind } from '@/engine/puzzleGenerator';

/**
 * Pure cross-platform geometric shape token for Sort & Match puzzles.
 */
export function ShapeGlyph({
  shape,
  color,
  size = 52,
}: {
  shape: ShapeKind;
  color: string;
  size?: number;
}) {
  if (shape === 'circle') {
    return (
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
        }}
      />
    );
  }

  if (shape === 'square') {
    return (
      <View
        style={{
          width: size * 0.92,
          height: size * 0.92,
          borderRadius: 12,
          borderCurve: 'continuous',
          backgroundColor: color,
        }}
      />
    );
  }

  if (shape === 'diamond') {
    return (
      <View
        style={{
          width: size * 0.72,
          height: size * 0.72,
          borderRadius: 8,
          backgroundColor: color,
          transform: [{ rotate: '45deg' }],
        }}
      />
    );
  }

  if (shape === 'triangle') {
    const half = Math.round(size * 0.52);
    return (
      <View
        style={[
          styles.triangle,
          {
            borderLeftWidth: half,
            borderRightWidth: half,
            borderBottomWidth: Math.round(size * 0.92),
            borderBottomColor: color,
          },
        ]}
      />
    );
  }

  return (
    <AppIcon
      name={shape === 'heart' ? 'heart' : 'star'}
      size={size}
      color={color}
    />
  );
}

const styles = StyleSheet.create({
  triangle: {
    width: 0,
    height: 0,
    backgroundColor: 'transparent',
    borderStyle: 'solid',
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
});
