import {
  type ConfigPlugin,
  createRunOncePlugin,
  withAndroidManifest,
  withDangerousMod,
  withInfoPlist,
} from 'expo/config-plugins';

// Loaded lazily in Node when Expo config plugin runs (avoids adding @types/node globally to RN tsconfig).
declare function require(moduleName: string): unknown;
type NodeFsPromises = {
  mkdir: (dir: string, options: { recursive: boolean }) => Promise<void>;
  writeFile: (file: string, data: string, encoding: string) => Promise<void>;
};
type NodePath = {
  join: (...segments: string[]) => string;
};

export const FORBIDDEN_ANDROID_PERMISSIONS = [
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
] as const;

const FORBIDDEN_IOS_PLIST_KEYS = [
  'NSUserTrackingUsageDescription',
  'NSMicrophoneUsageDescription',
  'NSLocationWhenInUseUsageDescription',
  'NSLocationAlwaysAndWhenInUseUsageDescription',
  'NSLocationAlwaysUsageDescription',
  'NSFaceIDUsageDescription',
  'SKAdNetworkItems',
] as const;

const DATA_EXTRACTION_RULES_XML = `<?xml version="1.0" encoding="utf-8"?>
<data-extraction-rules>
    <cloud-backup disableIfNoEncryptionCapabilities="true">
        <exclude domain="root" path="." />
        <exclude domain="file" path="." />
        <exclude domain="database" path="." />
        <exclude domain="sharedpref" path="." />
        <exclude domain="external" path="." />
    </cloud-backup>
    <device-transfer>
        <exclude domain="root" path="." />
        <exclude domain="file" path="." />
        <exclude domain="database" path="." />
        <exclude domain="sharedpref" path="." />
        <exclude domain="external" path="." />
    </device-transfer>
</data-extraction-rules>
`;

export type KidsComplianceOptions = {
  appStoreTarget?: string;
};

/**
 * Build-time compliance plugin enforcing COPPA 2026, India DPDP S.9,
 * Apple Kids Category, and Google Play Families requirements:
 * - Explicitly strips AD_ID and forbidden Android permissions with tools:node="remove"
 * - Disables Android cloud auto-backup & Android 12+ data extraction / D2D transfer
 * - Strips tracking/mic/location/SKAdNetwork keys from iOS Info.plist
 */
export const withKidsCompliance: ConfigPlugin<KidsComplianceOptions | void> = (
  config,
  options,
) => {
  const isAppleKids =
    (options?.appStoreTarget ?? process.env.APP_STORE_TARGET) === 'APPLE_KIDS';

  // Write res/xml/data_extraction_rules.xml for Android 12+ (API 31+)
  config = withDangerousMod(config, [
    'android',
    async (modConfig) => {
      const fs = require('fs/promises') as NodeFsPromises;
      const pathMod = require('path') as NodePath;
      const xmlDir = pathMod.join(
        modConfig.modRequest.platformProjectRoot,
        'app',
        'src',
        'main',
        'res',
        'xml',
      );
      await fs.mkdir(xmlDir, { recursive: true });
      await fs.writeFile(
        pathMod.join(xmlDir, 'data_extraction_rules.xml'),
        DATA_EXTRACTION_RULES_XML,
        'utf8',
      );
      return modConfig;
    },
  ]);

  // Android Manifest Hardening
  config = withAndroidManifest(config, (modConfig) => {
    const manifest = modConfig.modResults.manifest;

    manifest.$ = manifest.$ ?? {};
    if (!manifest.$['xmlns:tools']) {
      manifest.$['xmlns:tools'] = 'http://schemas.android.com/tools';
    }

    const forbiddenSet = new Set<string>(FORBIDDEN_ANDROID_PERMISSIONS);
    const existing = Array.isArray(manifest['uses-permission'])
      ? manifest['uses-permission']
      : [];

    const retained = existing.filter((entry) => {
      const name = entry?.$?.['android:name'];
      return typeof name !== 'string' || !forbiddenSet.has(name);
    });

    const removals = FORBIDDEN_ANDROID_PERMISSIONS.map((permission) => ({
      $: {
        'android:name': permission,
        'tools:node': 'remove',
      },
    }));

    manifest['uses-permission'] = [...retained, ...removals] as typeof existing;

    const application = manifest.application?.[0];
    if (application) {
      application.$ = application.$ ?? {};
      application.$['android:allowBackup'] = 'false';
      application.$['android:fullBackupContent'] = 'false';
      application.$['android:dataExtractionRules'] = '@xml/data_extraction_rules';
    }

    return modConfig;
  });

  // iOS Info.plist Hardening
  config = withInfoPlist(config, (modConfig) => {
    const plist = modConfig.modResults;

    for (const key of FORBIDDEN_IOS_PLIST_KEYS) {
      if (key in plist) {
        delete plist[key];
      }
    }

    if (Array.isArray(plist.UIBackgroundModes)) {
      const filtered = plist.UIBackgroundModes.filter(
        (mode) => mode !== 'audio' && mode !== 'voip' && mode !== 'location',
      );
      if (filtered.length > 0) {
        plist.UIBackgroundModes = filtered;
      } else {
        delete plist.UIBackgroundModes;
      }
    }

    if (isAppleKids) {
      delete plist.GADApplicationIdentifier;
      delete plist.GADIsAdManagerApp;
    }

    plist.ITSAppUsesNonExemptEncryption = false;

    return modConfig;
  });

  return config;
};

export default createRunOncePlugin(
  withKidsCompliance,
  'jignyakids-compliance',
  '1.0.0',
);
