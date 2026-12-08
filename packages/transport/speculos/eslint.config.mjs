import config, { transport } from "@ledgerhq/eslint-config-dsdk";

export default [
  ...config,
  ...transport(),
  // Warn only: HttpSpeculosDatasource is still exported from internal/
  {
    files: ["src/index.ts"],
    rules: { "layers/internal-not-exported": "warn" },
  },
  {
    ignores: ["eslint.config.mjs", "vitest.config.mjs", "lib/*"],
    languageOptions: {
      parserOptions: {
        project: "./tsconfig.json",
      },
    },
  },
];
