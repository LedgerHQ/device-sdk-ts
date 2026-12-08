import eslintComments from "@eslint-community/eslint-plugin-eslint-comments";
import tseslint from "typescript-eslint";

export const productionSourceIgnores = [
  "**/*.test.ts",
  "**/*.test.tsx",
  "**/__tests__/**",
  "**/__mocks__/**",
  "**/__fixtures__/**",
];

// Same base rule under another name, so each layer rule can be configured,
// silenced and reported on its own id.
const restricted = tseslint.plugin.rules["no-restricted-imports"];

const layers = {
  rules: {
    "index-only-api": restricted,
    "api-internal-type-only": restricted,
    ladder: restricted,
    "command-is-leaf": restricted,
    "command-no-command": restricted,
    "internal-not-exported": restricted,
  },
};

const USE_CASES = [
  "@internal/use-cases",
  "@internal/use-cases/**",
  "@internal/*/use-case",
  "@internal/*/use-case/**",
];
// A bare "@api" group would also match everything below it (gitignore
// semantics), so the exact "@api" import is banned through `paths` instead.
const API_ROOT = "@api";
const API_ENTRY = ["@api/index", "@api/Signer*"];
const DEFAULT_SIGNER = ["@internal/DefaultSigner*"];
const APP_BINDER = ["@internal/app-binder/*AppBinder"];
const DEVICE_ACTION = ["@internal/app-binder/device-action/**"];
const TASK = ["@internal/app-binder/task/**"];
const SERVICES = ["@internal/app-binder/services/**"];

const withDocs = (text, rule) =>
  `${text} See packages/tools/ldmk-tool/guardrails/README.md#layers-${rule}`;

// Registered on every file, so a package can lower a layer rule with a plain
// { files, rules } block whose files are wider than the rule's own.
const layersPlugin = { files: ["**/*.ts", "**/*.tsx"], plugins: { layers } };

const layerBlock = ({ rule, files, ignores = [], options }) => ({
  files,
  ignores: [...productionSourceIgnores, ...ignores],
  rules: { [`layers/${rule}`]: ["error", options] },
});

// Type imports go up freely (only commands are strict about them): the ladder
// is about which code runs, not which types are named.
const ladderBlock = (files, bannedGroups) => {
  const message = withDocs(
    "A layer imports only from the layers below it, never from the ones above. Type imports are allowed.",
    "ladder",
  );
  return layerBlock({
    rule: "ladder",
    files,
    options: {
      paths: [{ name: API_ROOT, message, allowTypeImports: true }],
      patterns: [{ group: bannedGroups, message, allowTypeImports: true }],
    },
  });
};

const aboveUseCases = [...API_ENTRY, ...DEFAULT_SIGNER];
const aboveAppBinder = [...aboveUseCases, ...USE_CASES];
const aboveDeviceAction = [...aboveAppBinder, ...APP_BINDER];
const aboveTask = [...aboveDeviceAction, ...DEVICE_ACTION];

const commandIsLeafMessage = withDocs(
  "A command is a leaf: it imports only from utils, the api models and shared code.",
  "command-is-leaf",
);

const commandNoCommandMessage = withDocs(
  "A command does not import another command. Share code through command/utils.",
  "command-no-command",
);

// Only in the presets: these comments are how a layer rule gets switched off,
// so they are checked where the layer rules apply.
const commentRules = {
  files: ["**/*.ts", "**/*.tsx"],
  ignores: productionSourceIgnores,
  plugins: { "@eslint-community/eslint-comments": eslintComments },
  rules: {
    "@eslint-community/eslint-comments/require-description": "error",
    "@eslint-community/eslint-comments/no-use": [
      "error",
      { allow: ["eslint-disable-next-line", "eslint-disable-line"] },
    ],
  },
};

// Only in the presets for now: apps also import public subpaths of external
// @ledgerhq packages (e.g. @ledgerhq/lumen-ui-react/symbols).
const deps = { rules: { "no-deep": restricted } };
const noDeep = {
  files: ["**/*.ts", "**/*.tsx"],
  plugins: { deps },
  rules: {
    "deps/no-deep": [
      "error",
      {
        patterns: [
          {
            group: ["@ledgerhq/*/**"],
            message:
              "Import a @ledgerhq package from its root only. See packages/tools/ldmk-tool/guardrails/README.md#deps-no-deep",
          },
        ],
      },
    ],
  },
};

export const signerKit = () => [
  commentRules,
  noDeep,
  layersPlugin,
  layerBlock({
    rule: "index-only-api",
    files: ["src/index.ts"],
    options: {
      patterns: [
        {
          regex: "^(?!@api/index$|reflect-metadata$)",
          message: withDocs(
            "src/index.ts exports the public API only, through @api/index.",
            "index-only-api",
          ),
        },
      ],
    },
  }),
  layerBlock({
    rule: "api-internal-type-only",
    files: ["src/api/**"],
    ignores: [
      "src/api/index.ts",
      "src/api/**/*Builder.ts",
      "src/api/**/*Factory.ts",
    ],
    options: {
      patterns: [
        {
          group: ["@internal/*", "@internal/**"],
          allowTypeImports: true,
          message: withDocs(
            "The api layer may only import types from internal.",
            "api-internal-type-only",
          ),
        },
      ],
    },
  }),
  ladderBlock(
    ["src/internal/use-cases/**", "src/internal/*/use-case/**"],
    aboveUseCases,
  ),
  ladderBlock(["src/internal/app-binder/*.ts"], aboveAppBinder),
  ladderBlock(["src/internal/app-binder/device-action/**"], aboveDeviceAction),
  ladderBlock(["src/internal/app-binder/task/**"], aboveTask),
  layerBlock({
    rule: "command-is-leaf",
    files: ["src/internal/app-binder/command/**"],
    options: {
      paths: [{ name: API_ROOT, message: commandIsLeafMessage }],
      patterns: [
        {
          group: [...aboveTask, ...TASK, ...SERVICES],
          message: commandIsLeafMessage,
        },
      ],
    },
  }),
  layerBlock({
    rule: "command-no-command",
    files: ["src/internal/app-binder/command/**"],
    ignores: ["**/command/utils/**"],
    options: {
      // Only a module named *Command is a command: helper folders such as
      // btc's client-command-handlers/ may import each other.
      patterns: [
        {
          regex: "^\\./([^/]+/)*[^/]*Command$",
          message: commandNoCommandMessage,
        },
        {
          regex: "^@internal/(.*/)?command/([^/]+/)*[^/]*Command$",
          message: commandNoCommandMessage,
        },
      ],
    },
  }),
];

export const transport = () => [
  commentRules,
  noDeep,
  layersPlugin,
  layerBlock({
    rule: "internal-not-exported",
    files: ["src/index.ts"],
    options: {
      patterns: [
        {
          regex: "^(\\./internal|@internal)(/|$)",
          message: withDocs(
            "src/index.ts must not export from internal.",
            "internal-not-exported",
          ),
        },
      ],
    },
  }),
];
