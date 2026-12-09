import { describe, expect, it } from "vitest";

import { lintKit, lintTransport, ruleIds } from "../lint.js";

const RULE = "@eslint-community/eslint-comments/no-use";

describe(RULE, () => {
  it.each([
    [
      "a block disable",
      "/* eslint-disable no-console -- why */\nconsole.log(1);\n",
    ],
    ["a file-level disable", "/* eslint-disable */\nconsole.log(1);\n"],
  ])("reports %s", async (_, code) => {
    expect(ruleIds(await lintKit(code))).toContain(RULE);
  });

  it.each([
    [
      "disable-next-line",
      "// eslint-disable-next-line no-console -- why\nconsole.log(1);\n",
    ],
    [
      "disable-line",
      "console.log(1); // eslint-disable-line no-console -- why\n",
    ],
  ])("accepts a described %s", async (_, code) => {
    expect(ruleIds(await lintKit(code))).not.toContain(RULE);
  });

  it("is in the transport preset too", async () => {
    const code = "/* eslint-disable no-console -- why */\nconsole.log(1);\n";

    expect(ruleIds(await lintTransport(code))).toContain(RULE);
  });
});
