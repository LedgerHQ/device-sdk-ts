import config, { transport } from "@ledgerhq/eslint-config-dsdk";

export default [
  ...config,
  ...transport(),
  {
    ignores: ["eslint.config.mjs", "lib/*", "vitest.*.mjs"],
    languageOptions: {
      parserOptions: {
        project: "./tsconfig.json",
      },
    },
  },
];
