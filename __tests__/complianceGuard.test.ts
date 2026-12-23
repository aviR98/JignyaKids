import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

const REQUIRED_ANDROID_STRIP = [
  'android.permission.RECORD_AUDIO',
  'com.google.android.gms.permission.AD_ID',
  'android.permission.ACCESS_ADSERVICES_AD_ID',
  'android.permission.ACCESS_ADSERVICES_ATTRIBUTION',
  'android.permission.ACCESS_FINE_LOCATION',
  'android.permission.ACCESS_COARSE_LOCATION',
  'android.permission.ACCESS_BACKGROUND_LOCATION',
  'android.permission.READ_PHONE_STATE',
  'android.permission.FOREGROUND_SERVICE_MICROPHONE',
  'android.permission.POST_NOTIFICATIONS',
];

const REQUIRED_IOS_STRIP = [
  'NSMicrophoneUsageDescription',
  'NSUserTrackingUsageDescription',
  'NSLocationWhenInUseUsageDescription',
  'NSLocationAlwaysAndWhenInUseUsageDescription',
  'SKAdNetworkItems',
];

const FORBIDDEN_TRACKING_OR_AD_DEPS = [
  'firebase',
  '@react-native-firebase',
  'react-native-google-mobile-ads',
  'expo-ads-admob',
  'admob',
  'appsflyer',
  'react-native-appsflyer',
  'adjust',
  'react-native-adjust',
  'amplitude',
  'mixpanel',
  'segment',
  '@segment',
  'sentry',
  '@sentry',
  'crashlytics',
  'react-native-fbsdk',
  'unity-ads',
  'applovin',
  'ironsource',
  'react-test-renderer',
];

function walkSourceFiles(dir: string, acc: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkSourceFiles(full, acc);
    } else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) {
      acc.push(full);
    }
  }
  return acc;
}

describe('2026 COPPA / DPDP Compliance & Design System Guardrails', () => {
  test('app.config.ts strips mic, AD_ID, tracking keys, and disables cloud backup', () => {
    const appConfig = fs.readFileSync(path.join(ROOT, 'app.config.ts'), 'utf8');

    for (const perm of REQUIRED_ANDROID_STRIP) {
      expect(appConfig).toContain(`'${perm}'`);
    }
    expect(appConfig).toContain('blockedPermissions: FORBIDDEN_ANDROID_PERMISSIONS');
    expect(appConfig).toContain('microphonePermission: false');
    expect(appConfig).toContain('recordAudioAndroid: false');
    expect(appConfig).toContain('enableBackgroundRecording: false');
    expect(appConfig).toContain('configureAndroidBackup: false');
    expect(appConfig).toContain('faceIDPermission: false');
    expect(appConfig).toContain("'./plugins/withKidsCompliance.ts'");
  });

  test('plugins/withKidsCompliance.ts enforces runtime strip lists for Android & iOS', () => {
    const plugin = fs.readFileSync(path.join(ROOT, 'plugins/withKidsCompliance.ts'), 'utf8');

    for (const perm of REQUIRED_ANDROID_STRIP) {
      expect(plugin).toContain(`'${perm}'`);
    }
    for (const key of REQUIRED_IOS_STRIP) {
      expect(plugin).toContain(`'${key}'`);
    }
    expect(plugin).toContain("'tools:node': 'remove'");
    expect(plugin).toContain("application.$['android:allowBackup'] = 'false'");
    expect(plugin).toContain("application.$['android:fullBackupContent'] = 'false'");
    expect(plugin).toContain("application.$['android:dataExtractionRules'] = '@xml/data_extraction_rules'");
    expect(plugin).toContain('delete plist[key]');
  });

  test('package.json contains zero ad, analytics, tracking, or deprecated test-renderer dependencies', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    const depNames = Object.keys(pkg.dependencies ?? {});
    const allDepNames = [...depNames, ...Object.keys(pkg.devDependencies ?? {})];

    for (const forbidden of FORBIDDEN_TRACKING_OR_AD_DEPS) {
      const hit =
        forbidden === 'react-test-renderer'
          ? allDepNames.some((d) => d === forbidden)
          : depNames.some((d) => d === forbidden || d.includes(forbidden));
      expect(hit ? `${forbidden} found!` : 'clean').toBe('clean');
    }
  });

  test('zero hardcoded #RRGGBB hex literals remain in src/ outside src/theme/', () => {
    const srcRoot = path.join(ROOT, 'src');
    const themeRoot = path.join(srcRoot, 'theme') + path.sep;
    const files = walkSourceFiles(srcRoot).filter(
      (file) => !file.startsWith(themeRoot),
    );
    const hexRe = /#[0-9a-fA-F]{6}\b/g;
    const violations: string[] = [];

    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      const lines = content.split('\n');
      lines.forEach((line, idx) => {
        const matches = line.match(hexRe);
        if (matches) {
          violations.push(
            `${path.relative(ROOT, file)}:${idx + 1} -> ${matches.join(', ')}`,
          );
        }
      });
    }

    expect(violations).toEqual([]);
  });
});
