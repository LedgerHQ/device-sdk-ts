import baseConfig from "@ledgerhq/vitest-config-dmk";
import { defineConfig } from "vitest/config";

export default defineConfig({
  ...baseConfig,
  test: {
    ...baseConfig.test,
    include: ["__tests__/**/*.test.js"],
  },
});
