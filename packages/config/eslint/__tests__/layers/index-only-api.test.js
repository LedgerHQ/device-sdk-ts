import { describe, expect, it } from "vitest";

import { lintKit, ruleIds } from "../lint.js";

const RULE = "layers/index-only-api";

describe(RULE, () => {
  it("reports an export from outside @api/index", async () => {
    const messages = await lintKit(
      'export * from "./internal/foo";\n',
      "src/index.ts",
    );

    expect(ruleIds(messages)).toContain(RULE);
  });

  it("reports an export from a module whose name starts with @api/index", async () => {
    const messages = await lintKit(
      'export * from "@api/indexUtils";\n',
      "src/index.ts",
    );

    expect(ruleIds(messages)).toContain(RULE);
  });

  it("accepts @api/index and reflect-metadata", async () => {
    const messages = await lintKit(
      'import "reflect-metadata";\nexport * from "@api/index";\n',
      "src/index.ts",
    );

    expect(ruleIds(messages)).not.toContain(RULE);
  });

  it("only checks src/index.ts", async () => {
    const messages = await lintKit(
      'export * from "./internal/foo";\n',
      "src/api/index.ts",
    );

    expect(ruleIds(messages)).not.toContain(RULE);
  });
});
