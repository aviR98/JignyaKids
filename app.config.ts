import type { ConfigContext, ExpoConfig } from 'expo/config';

const APP_STORE_TARGET = process.env.APP_STORE_TARGET ?? 'STANDARD';
const IS_APPLE_KIDS = APP_STORE_TARGET === 'APPLE_KIDS';
// Android-only conditional ads remain strictly disabled unless explicitly opted in
// and never enabled on APPLE_KIDS builds.
const ENABLE_ANDROID_ADS =
  !IS_APPLE_KIDS && process.env.ENABLE_ANDROID_ADS === 'true';

const FORBIDDEN_ANDROID_PERMISSIONS = [
  'com.google.android.gms.permission.AD_ID',
  'android.permission.ACCESS_ADSERVICES_AD_ID',
  'android.permission.ACCESS_ADSERVICES_ATTRIBUTION',
  'android.permission.RECORD_AUDIO',
  'android.permission.ACCESS_FINE_LOCATION',
  'android.permission.ACCESS_COARSE_LOCATION',
  'android.permission.ACCESS_BACKGROUND_LOCATION',
  'android.permission.READ_PHONE_STATE',
  'android.permission.READ_PHONE_NUMBERS',
  'android.permission.FOREGROUND_SERVICE_MICROPHONE',
  'android.permission.POST_NOTIFICATIONS',
];

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'JignyaKids',
  slug: 'jignyakids',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'jignyakids',
  userInterfaceStyle: 'light',
  ios: {
    bundleIdentifier: 'com.jignyakids.app',
    supportsTablet: true,
    icon: './assets/images/icon.png',
    infoPlist: {
      CADisableMinimumFrameDurationOnPhone: true,
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    package: 'com.jignyakids.app',
    adaptiveIcon: {
      backgroundColor: '#FFD000',
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
    blockedPermissions: FORBIDDEN_ANDROID_PERMISSIONS,
  },
  web: {
    output: 'static',
    bundler: 'metro',
    favicon: './assets/images/favicon.png',
  },
  plugins: [
    'expo-router',
    [
      'expo-splash-screen',
      {
        backgroundColor: '#FFF9F0',
        image: './assets/images/splash-icon.png',
        imageWidth: 180,
      },
    ],
    'expo-sqlite',
    'expo-asset',
    [
      'expo-audio',
      {
        microphonePermission: false,
        recordAudioAndroid: false,
        enableBackgroundRecording: false,
        enableBackgroundPlayback: false,
      },
    ],
    'expo-sharing',
    [
      'expo-secure-store',
      {
        configureAndroidBackup: false,
        faceIDPermission: false,
      },
    ],
    // Runs last so it strips any forbidden permissions or iOS tracking keys injected by other plugins.
    [
      './plugins/withKidsCompliance.ts',
      {
        appStoreTarget: APP_STORE_TARGET,
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
  extra: {
    appStoreTarget: APP_STORE_TARGET,
    isAppleKids: IS_APPLE_KIDS,
    androidAdsEnabled: ENABLE_ANDROID_ADS,
    privacyPolicyUrl: 'https://jignyakids.com/privacy',
    websiteUrl: 'https://jignyakids.com',
    // New Architecture (Fabric + Hermes) is always enabled on Expo SDK 58 / RN 0.88.
    architecture: 'new-arch-fabric-hermes',
  },
});
