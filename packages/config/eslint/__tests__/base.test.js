// What the guardrails added to the base config, for every package.
import { describe, expect, it } from "vitest";

import { isIgnoredByBase, lintBase } from "./lint.js";

describe("reportUnusedDisableDirectives", () => {
  it("reports an unused disable directive as an error", async () => {
    const messages = await lintBase(
      "// eslint-disable-next-line no-console -- why\nexport const a = 1;\n",
    );

    const unused = messages.find((message) =>
      message.message.includes("Unused eslint-disable directive"),
    );
    expect(unused?.severity).toBe(2);
  });
});

describe("guardrails.config.mjs", () => {
  it("is not linted, as it is in no tsconfig project", async () => {
    expect(await isIgnoredByBase("guardrails.config.mjs")).toBe(true);
  });
});
