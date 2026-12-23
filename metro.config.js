const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

for (const ext of ['glb', 'gltf', 'bin']) {
  if (!config.resolver.assetExts.includes(ext)) {
    config.resolver.assetExts.push(ext);
  }
}

// three@0.188+'s CJS entry (build/three.cjs) calls Node's process.emitWarning(),
// which is undefined on React Native Hermes. Resolve all 'three' imports/requires
// to the single ESM build so CJS packages like @react-three/fiber share one instance.
const THREE_ESM_ENTRY = path.resolve(
  __dirname,
  'node_modules/three/build/three.module.js',
);

const defaultResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'three') {
    return {
      type: 'sourceFile',
      filePath: THREE_ESM_ENTRY,
    };
  }
  if (defaultResolveRequest) {
    return defaultResolveRequest(context, moduleName, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
