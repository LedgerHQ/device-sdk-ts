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
 * Metro configuration
 * https://reactnative.dev/docs/metro
 *
 * @type {import('metro-config').MetroConfig}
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
