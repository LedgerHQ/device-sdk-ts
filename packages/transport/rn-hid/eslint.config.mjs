import config, { transport } from "@ledgerhq/eslint-config-dsdk";

export default [
  ...config,
  ...transport(),
  {
    languageOptions: {
      parserOptions: {
        project: "./tsconfig.json",
      },
    },
  },
];
