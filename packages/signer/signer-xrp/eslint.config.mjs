import config, { signerKit } from "@ledgerhq/eslint-config-dsdk";

export default [
  ...config,
  ...signerKit(),
  {
    ignores: ["eslint.config.mjs", "lib/*", "vitest.*.mjs"],
    languageOptions: {
      parserOptions: {
        project: "./tsconfig.json",
      },
    },
  },
];
