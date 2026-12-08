import config, {
  nodeRuntimeOverrides,
  transport,
} from "@ledgerhq/eslint-config-dsdk";

export default [
  ...config,
  ...transport(),
  ...nodeRuntimeOverrides,
  {
    ignores: ["eslint.config.mjs", "lib/*", "vitest.*.mjs"],
    languageOptions: {
      parserOptions: {
        project: "./tsconfig.json",
      },
    },
  },
];
