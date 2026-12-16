import config, { transport } from "@ledgerhq/eslint-config-dsdk";

export default [
  ...config,
  ...transport(),
  {
    ignores: ["eslint.config.mjs", "vitest.config.mjs", "lib/*"],
    languageOptions: {
      parserOptions: {
        project: "./tsconfig.json",
      },
    },
  },
];
