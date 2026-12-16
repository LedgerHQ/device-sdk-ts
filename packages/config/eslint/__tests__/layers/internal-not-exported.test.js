import { describe, expect, it } from "vitest";

import { lintKit, lintTransport, ruleIds } from "../lint.js";

const RULE = "layers/internal-not-exported";

describe(RULE, () => {
  it.each(["./internal/foo", "./internal", "@internal/foo"])(
    "reports an export from %s",
    async (source) => {
      const messages = await lintTransport(
        `export * from "${source}";\n`,
        "src/index.ts",
      );

      expect(ruleIds(messages)).toContain(RULE);
    },
  );

  it.each(["@api/index", "./internalTypes"])(
    "accepts an export from %s",
    async (source) => {
      const messages = await lintTransport(
        `export * from "${source}";\n`,
        "src/index.ts",
      );

      expect(ruleIds(messages)).not.toContain(RULE);
    },
  );

  it("is only in the transport preset", async () => {
    const messages = await lintKit(
      'export * from "./internal/foo";\n',
      "src/index.ts",
    );

    expect(ruleIds(messages)).not.toContain(RULE);
  });
});
