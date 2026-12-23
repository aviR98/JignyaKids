/* global jest */

// In-memory MMKV v4 Nitro mock for Jest unit & component tests.
jest.mock('react-native-mmkv', () => {
  const createStore = () => {
    const map = new Map();
    return {
      getString: (k) => (map.has(k) ? String(map.get(k)) : undefined),
      set: (k, v) => {
        map.set(k, v);
      },
      remove: (k) => {
        map.delete(k);
      },
      clearAll: () => {
        map.clear();
      },
    };
  };
  return {
    createMMKV: jest.fn(() => createStore()),
    MMKV: jest.fn(() => createStore()),
  };
});

jest.mock('expo-haptics', () => ({
  selectionAsync: jest.fn(() => Promise.resolve()),
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
}));

jest.mock('expo-speech', () => ({
  speak: jest.fn(),
  stop: jest.fn(() => Promise.resolve()),
  getAvailableVoicesAsync: jest.fn(() => Promise.resolve([])),
}));

jest.mock('expo-audio', () => ({
  createAudioPlayer: jest.fn(() => ({
    play: jest.fn(),
    pause: jest.fn(),
    remove: jest.fn(),
    addListener: jest.fn(() => ({ remove: jest.fn() })),
  })),
  setAudioModeAsync: jest.fn(() => Promise.resolve()),
}));

jest.mock('expo-symbols', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    SymbolView: (props) => React.createElement(View, props),
  };
});

jest.mock('expo-gl', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    GLView: (props) => React.createElement(View, props),
  };
});

jest.mock('expo-device', () => ({
  totalMemory: 4 * 1024 * 1024 * 1024,
  deviceYearClass: 2023,
  isDevice: true,
  brand: 'TestBrand',
  modelName: 'TestTablet',
}));

jest.mock('react-native-worklets', () => ({
  scheduleOnRN: (fn, ...args) => fn(...args),
}));

// Lightweight Reanimated 4 mock preserving style evaluation without worklet runtime.
jest.mock('react-native-reanimated', () => {
  const React = require('react');
  const { View, Text } = require('react-native');
  const makeShared = (initial) => {
    let val = initial;
    return {
      get value() {
        return val;
      },
      set value(next) {
        val = next;
      },
      get: () => val,
      set: (next) => {
        val = next;
      },
    };
  };
  const easingFn = (t) => t;
  const Easing = {
    linear: easingFn,
    ease: easingFn,
    out: () => easingFn,
    inOut: () => easingFn,
    bezier: () => easingFn,
  };
  const AnimatedView = React.forwardRef((props, ref) =>
    React.createElement(View, { ...props, ref }),
  );
  AnimatedView.displayName = 'Animated.View';
  const AnimatedText = React.forwardRef((props, ref) =>
    React.createElement(Text, { ...props, ref }),
  );
  AnimatedText.displayName = 'Animated.Text';
  const Animated = {
    View: AnimatedView,
    Text: AnimatedText,
  };
  return {
    __esModule: true,
    default: Animated,
    ...Animated,
    Easing,
    useSharedValue: (init) => React.useRef(makeShared(init)).current,
    useAnimatedStyle: (factory) => factory(),
    useReducedMotion: () => false,
    withTiming: (toValue) => toValue,
    withSpring: (toValue) => toValue,
    withDelay: (_ms, anim) => anim,
    withSequence: (...anims) => anims[anims.length - 1],
    cancelAnimation: jest.fn(),
  };
});
