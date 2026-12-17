const { withRozenite } = require("@rozenite/metro");
const { getDefaultConfig, mergeConfig } = require("@react-native/metro-config");
const {
  wrapWithReanimatedMetroConfig,
} = require("react-native-reanimated/metro-config");
const path = require("path");

const nodeModulesPaths = [
  path.resolve(__dirname, "node_modules"),
  path.resolve(__dirname, "..", "..", "node_modules"),
  path.resolve(__dirname, "..", "..", "node_modules", ".pnpm"),
];

/**
 * Packages the app must bundle once, in the app's version. The app has its own
 * React and React Native, newer than the repo's: a workspace package that the
 * app imports, like the mock server device, would otherwise bring its own copy.
 */
const APP_SINGLETONS = [
  "react",
  "react-native",
  "react-native-gesture-handler",
  "react-native-reanimated",
  "react-native-safe-area-context",
  "react-native-screens",
  "react-native-svg",
  "react-native-worklets",
];
const APP_ENTRY = path.resolve(__dirname, "index.js");

const isAppSingleton = moduleName =>
  APP_SINGLETONS.some(
    name => moduleName === name || moduleName.startsWith(`${name}/`),
  );

/**
 * Metro configuration
 * https://reactnative.dev/docs/metro
 *
 * @type {import('@react-native/metro-config').MetroConfig}
 */
const config = {
  projectRoot: __dirname,
  watchFolders: [path.resolve(__dirname, "../../")],
  resolver: {
    unstable_enablePackageExports: true,
    // Ledger Wallet's resolution: a package's browser build may rely on Web APIs.
    unstable_conditionNames: ["react-native", "import", "require"],
    resolverMainFields: [
      "browser",
      "react-native",
      "import",
      "require",
      "main",
    ],
    nodeModulesPaths,
    resolveRequest: (context, moduleName, platform) => {
      // The singletons resolve as if the app imported them.
      if (isAppSingleton(moduleName)) {
        return context.resolveRequest(
          { ...context, originModulePath: APP_ENTRY },
          moduleName,
          platform,
        );
      }
      // Babel's compiled output requires its helpers as CommonJS: their
      // "import" build is an ES module, which breaks the interop helpers.
      if (moduleName.startsWith("@babel/runtime/")) {
        return context.resolveRequest(
          { ...context, unstable_conditionNames: ["react-native", "require"] },
          moduleName,
          platform,
        );
      }
      return context.resolveRequest(context, moduleName, platform);
    },
  },
  transformer: {
    getTransformOptions: async () => ({
      transform: {
        experimentalImportSupport: false,
        inlineRequires: true,
      },
    }),
  },
};

module.exports = withRozenite(
  wrapWithReanimatedMetroConfig(
    mergeConfig(getDefaultConfig(__dirname), config),
  ),
  { enabled: true },
);
