import config, { signerKit } from "@ledgerhq/eslint-config-dsdk";

export default [
  ...config,
  ...signerKit(),
  // Warn only: profiles still import BTC_LEGACY_ERRORS and SIGHASH values from internal/
  { files: ["src/api/**"], rules: { "layers/api-internal-type-only": "warn" } },
  {
    ignores: ["eslint.config.mjs", "lib", "vitest.*.mjs"],
    languageOptions: {
      parserOptions: {
        project: "./tsconfig.json",
      },
    },
  },
];
