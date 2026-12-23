import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { ComponentProps } from 'react';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';

export type MaterialIconName = ComponentProps<typeof MaterialIcons>['name'];

export type AppIconName =
  | 'map'
  | 'star'
  | 'speaker'
  | 'mute'
  | 'lock'
  | 'settings'
  | 'brush'
  | 'shapes'
  | 'check'
  | 'close'
  | 'back'
  | 'refresh'
  | 'moon'
  | 'calm'
  | 'pdf'
  | 'share'
  | 'sparkle'
  | 'egg'
  | 'child'
  | 'play'
  | 'clock'
  | 'globe'
  | 'shield'
  | 'eraser'
  | 'heart'
  | 'arrowRight'
  | 'certificate'
  | 'flame'
  | 'bolt'
  | 'pets'
  | 'trophy'
  | 'book'
  | 'math'
  | 'puzzle'
  | 'hint'
  | 'micOff'
  | 'backspace'
  | 'trending'
  | 'download'
  | 'link'
  | 'home'
  | 'berry'
  | 'verified'
  | 'family'
  | 'music'
  | 'chevronRight'
  | 'add'
  | 'forest'
  | 'water'
  | 'psychology'
  | 'sun'
  | 'cloud'
  | 'cookie'
  | 'undo'
  | 'pause'
  | 'stop'
  | 'wifiOff'
  | 'fullscreen'
  | 'fullscreenExit';

const ICON_MAP: Record<
  AppIconName,
  { sf: SymbolViewProps['name']; md: MaterialIconName }
> = {
  map: { sf: 'map.fill', md: 'map' },
  star: { sf: 'star.fill', md: 'star' },
  speaker: { sf: 'speaker.wave.2.fill', md: 'volume-up' },
  mute: { sf: 'speaker.slash.fill', md: 'volume-off' },
  lock: { sf: 'lock.fill', md: 'lock' },
  settings: { sf: 'gearshape.fill', md: 'settings' },
  brush: { sf: 'scribble.variable', md: 'gesture' },
  shapes: { sf: 'square.circle.fill', md: 'category' },
  check: { sf: 'checkmark.circle.fill', md: 'check-circle' },
  close: { sf: 'xmark', md: 'close' },
  back: { sf: 'chevron.left', md: 'chevron-left' },
  refresh: { sf: 'arrow.clockwise', md: 'refresh' },
  moon: { sf: 'moon.stars.fill', md: 'bedtime' },
  calm: { sf: 'leaf.fill', md: 'spa' },
  pdf: { sf: 'doc.text.fill', md: 'picture-as-pdf' },
  share: { sf: 'square.and.arrow.up', md: 'share' },
  sparkle: { sf: 'sparkles', md: 'auto-awesome' },
  egg: { sf: 'gift.fill', md: 'card-giftcard' },
  child: { sf: 'face.smiling.fill', md: 'sentiment-satisfied-alt' },
  play: { sf: 'play.fill', md: 'play-arrow' },
  clock: { sf: 'clock.fill', md: 'schedule' },
  globe: { sf: 'globe', md: 'translate' },
  shield: { sf: 'checkmark.shield.fill', md: 'verified-user' },
  eraser: { sf: 'eraser.fill', md: 'cleaning-services' },
  heart: { sf: 'heart.fill', md: 'favorite' },
  arrowRight: { sf: 'arrow.right', md: 'arrow-forward' },
  certificate: { sf: 'rosette', md: 'workspace-premium' },
  flame: { sf: 'flame.fill', md: 'local-fire-department' },
  bolt: { sf: 'bolt.fill', md: 'bolt' },
  pets: { sf: 'pawprint.fill', md: 'pets' },
  trophy: { sf: 'trophy.fill', md: 'emoji-events' },
  book: { sf: 'book.fill', md: 'menu-book' },
  math: { sf: 'plus.forwardslash.minus', md: 'calculate' },
  puzzle: { sf: 'puzzlepiece.fill', md: 'extension' },
  hint: { sf: 'lightbulb.fill', md: 'lightbulb' },
  micOff: { sf: 'mic.slash.fill', md: 'mic-off' },
  backspace: { sf: 'delete.left.fill', md: 'backspace' },
  trending: { sf: 'chart.line.uptrend.xyaxis', md: 'trending-up' },
  download: { sf: 'arrow.down.circle.fill', md: 'download' },
  link: { sf: 'link', md: 'link' },
  home: { sf: 'house.fill', md: 'cottage' },
  berry: { sf: 'leaf.circle.fill', md: 'eco' },
  verified: { sf: 'checkmark.seal.fill', md: 'verified' },
  family: { sf: 'figure.2.and.child.holdinghands', md: 'family-restroom' },
  music: { sf: 'music.note', md: 'music-note' },
  chevronRight: { sf: 'chevron.right', md: 'chevron-right' },
  add: { sf: 'plus', md: 'add' },
  forest: { sf: 'tree.fill', md: 'forest' },
  water: { sf: 'drop.fill', md: 'water' },
  psychology: { sf: 'brain.head.profile', md: 'psychology' },
  sun: { sf: 'sun.max.fill', md: 'wb-sunny' },
  cloud: { sf: 'cloud.fill', md: 'cloud' },
  cookie: { sf: 'circle.grid.2x2.fill', md: 'cookie' },
  undo: { sf: 'arrow.uturn.backward', md: 'undo' },
  pause: { sf: 'pause.fill', md: 'pause' },
  stop: { sf: 'stop.fill', md: 'stop' },
  wifiOff: { sf: 'wifi.slash', md: 'wifi-off' },
  fullscreen: { sf: 'arrow.up.left.and.arrow.down.right', md: 'fullscreen' },
  fullscreenExit: { sf: 'arrow.down.right.and.arrow.up.left', md: 'fullscreen-exit' },
};

export type AppIconProps = {
  name: AppIconName;
  size?: number;
  color: string;
  style?: StyleProp<ViewStyle>;
};

export function AppIcon({ name, size = 24, color, style }: AppIconProps) {
  const mapped = ICON_MAP[name];

  if (process.env.EXPO_OS === 'ios') {
    return (
      <SymbolView
        name={mapped.sf}
        tintColor={color}
        resizeMode="scaleAspectFit"
        weight="semibold"
        style={[{ width: size, height: size }, style]}
      />
    );
  }

  return (
    <MaterialIcons
      name={mapped.md}
      size={size}
      color={color}
      style={style as StyleProp<TextStyle>}
    />
  );
}
