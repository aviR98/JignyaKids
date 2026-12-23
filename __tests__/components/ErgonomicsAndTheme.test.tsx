import fs from 'node:fs';
import path from 'node:path';

import { render } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { ClayButton } from '@/components/clay-button';
import { getThemePalette, touchTarget } from '@/theme/tokens';

function expectMinTouchTarget(node: { props: { style?: unknown } }) {
  const flat = StyleSheet.flatten(node.props.style as Parameters<typeof StyleSheet.flatten>[0]);
  expect(Number(flat?.minHeight ?? 0)).toBeGreaterThanOrEqual(56);
  expect(Number(flat?.minWidth ?? 0)).toBeGreaterThanOrEqual(56);
}

describe('Kid Ergonomics (>= 56px) & Calm Focus Theme Tokens', () => {
  test('ClayButton enforces minHeight >= 56 and minWidth >= 56 for sm, md, and lg', async () => {
    const screen = await render(
      <>
        <ClayButton testID="btn-sm" size="sm" label="Small" />
        <ClayButton testID="btn-md" size="md" label="Medium" />
        <ClayButton testID="btn-lg" size="lg" label="Large" />
      </>,
    );

    expect(touchTarget.min).toBeGreaterThanOrEqual(56);
    expectMinTouchTarget(screen.getByTestId('btn-sm'));
    expectMinTouchTarget(screen.getByTestId('btn-md'));
    expectMinTouchTarget(screen.getByTestId('btn-lg'));
  });

  test('activity answerTile and dropSlot enforce >= 56px ergonomics', () => {
    const sortMatchSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/app/game/sort-match.tsx'),
      'utf8',
    );
    const answerTileMatch = sortMatchSrc.match(/answerTile:\s*\{[\s\S]*?\}/);
    const dropSlotMatch = sortMatchSrc.match(/dropSlot:\s*\{[\s\S]*?\}/);
    expect(answerTileMatch).not.toBeNull();
    expect(dropSlotMatch).not.toBeNull();

    const answerMinH = Number(answerTileMatch?.[0].match(/minHeight:\s*(\d+)/)?.[1] ?? 0);
    const dropMinW = Number(dropSlotMatch?.[0].match(/minWidth:\s*(\d+)/)?.[1] ?? 0);
    const dropMinH = Number(dropSlotMatch?.[0].match(/minHeight:\s*(\d+)/)?.[1] ?? 0);

    expect(answerMinH).toBeGreaterThanOrEqual(56);
    expect(dropMinW).toBeGreaterThanOrEqual(56);
    expect(dropMinH).toBeGreaterThanOrEqual(56);
  });

  test('getThemePalette(true) returns softened Calm Focus Mode tokens with no pure black', () => {
    const standard = getThemePalette(false);
    const calm = getThemePalette(true);

    // Core canvas and action accents must soften distinctly in Calm Focus Mode.
    expect(calm.canvasWarm).not.toBe(standard.canvasWarm);
    expect(calm.primary).not.toBe(standard.primary);
    expect(calm.success).not.toBe(standard.success);
    expect(calm.play).not.toBe(standard.play);
    expect(calm.sky).not.toBe(standard.sky);
    expect(calm.magic).not.toBe(standard.magic);

    // Locked DESIGN.md standard tokens remain intact.
    expect(standard.canvasWarm).toBe('#FFF9F0');
    expect(standard.primary).toBe('#FFD000');
    expect(standard.success).toBe('#2ECC71');
    expect(standard.play).toBe('#FF6B4A');
    expect(standard.text).toBe('#1E293B');

    // Never emit pure black (#000000) in either palette.
    for (const value of [...Object.values(standard), ...Object.values(calm)]) {
      expect(String(value).toUpperCase()).not.toBe('#000000');
    }
  });
});
