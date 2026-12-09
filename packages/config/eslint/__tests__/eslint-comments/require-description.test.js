import { describe, expect, it } from "vitest";

import { lintBase, lintKit, lintTransport, ruleIds } from "../lint.js";

const RULE = "@eslint-community/eslint-comments/require-description";
const UNDESCRIBED = "// eslint-disable-next-line no-console\nconsole.log(1);\n";

describe(RULE, () => {
  it("reports a disable directive without a description", async () => {
    expect(ruleIds(await lintKit(UNDESCRIBED))).toContain(RULE);
  });

  it("accepts a disable directive with a description", async () => {
    const messages = await lintKit(
      "// eslint-disable-next-line no-console -- why\nconsole.log(1);\n",
    );

    expect(ruleIds(messages)).not.toContain(RULE);
  });

  it("is in the transport preset too", async () => {
    expect(ruleIds(await lintTransport(UNDESCRIBED))).toContain(RULE);
  });

  it("ignores test files", async () => {
    expect(ruleIds(await lintKit(UNDESCRIBED, "src/a.test.ts"))).not.toContain(
      RULE,
    );
  });

  it("is only in the presets", async () => {
    expect(ruleIds(await lintBase(UNDESCRIBED))).not.toContain(RULE);
  });
});
