// The libraries that use Node's global Buffer: bitcoinjs-lib with bip174 and
// typeforce, and borsh. Each gets its own, imported from the buffer package, so
// the app needs no global Buffer.
const BUFFER_USERS =
  /[\\/]node_modules[\\/](?:bitcoinjs-lib|bip174|typeforce|borsh)[\\/]/;

const importBuffer = ({ types: t }) => ({
  visitor: {
    Program(path) {
      if (path.scope.hasBinding("Buffer") || !path.scope.hasGlobal("Buffer")) {
        return;
      }
      path.unshiftContainer(
        "body",
        t.variableDeclaration("var", [
          t.variableDeclarator(
            t.identifier("Buffer"),
            t.memberExpression(
              t.callExpression(t.identifier("require"), [
                t.stringLiteral("buffer"),
              ]),
              t.identifier("Buffer"),
            ),
          ),
        ]),
      );
    },
  },
});

module.exports = {
  presets: ["module:@react-native/babel-preset"],
  plugins: [
    [
      "module-resolver",
      {
        alias: {
          // This needs to be mirrored in tsconfig.json
          _providers: "./src/providers",
          _components: "./src/components",
          _screens: "./src/screens",
          _hooks: "./src/hooks",
          _navigators: "./src/navigators",
          _reducers: "./src/reducers",
          _services: "./src/services",
        },
      },
    ],
    "react-native-reanimated/plugin",
  ],
  overrides: [{ test: BUFFER_USERS, plugins: [importBuffer] }],
};
