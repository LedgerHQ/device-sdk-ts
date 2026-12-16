import { describe, expect, it } from "vitest";

import { importOf, lintKit, ruleIds, typeImportOf } from "../lint.js";

const RULE = "layers/api-internal-type-only";

describe(RULE, () => {
  it("reports a value import from internal in the api layer", async () => {
    const messages = await lintKit(
      importOf("@internal/x"),
      "src/api/model/Foo.ts",
    );

    expect(ruleIds(messages)).toContain(RULE);
  });

  it("reports a value import from deep inside internal", async () => {
    const messages = await lintKit(
      importOf("@internal/app-binder/task/FooTask"),
      "src/api/model/Foo.ts",
    );

    expect(ruleIds(messages)).toContain(RULE);
  });

  it("accepts a type import from internal", async () => {
    const messages = await lintKit(
      typeImportOf("@internal/x"),
      "src/api/model/Foo.ts",
    );

    expect(ruleIds(messages)).not.toContain(RULE);
  });

  it.each([
    "src/api/index.ts",
    "src/api/SignerFooBuilder.ts",
    "src/api/model/FooFactory.ts",
  ])("accepts a value import in %s", async (filePath) => {
    const messages = await lintKit(importOf("@internal/x"), filePath);

    expect(ruleIds(messages)).not.toContain(RULE);
  });

  it("ignores test files", async () => {
    const messages = await lintKit(
      importOf("@internal/x"),
      "src/api/model/Foo.test.ts",
    );

    expect(ruleIds(messages)).not.toContain(RULE);
  });

  it("can be lowered to a warning on a wider files glob", async () => {
    const warnOnApi = {
      files: ["src/**"],
      rules: { [RULE]: "warn" },
    };

    const messages = await lintKit(
      importOf("@internal/x"),
      "src/api/model/Foo.ts",
      [warnOnApi],
    );

    const message = messages.find(({ ruleId }) => ruleId === RULE);
    expect(message?.severity).toBe(1);
  });
});
