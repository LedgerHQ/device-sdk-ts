import { describe, expect, it } from "vitest";

import { makeComplete, releaseConfigOf, reportOf } from "../../helpers.mjs";

const RULE = "guardrails/exception-reason";

const withConfig = (guardrailsConfig) => makeComplete({ guardrailsConfig });

describe(RULE, () => {
  it("accepts a package without guardrails.config.mjs", async () => {
    expect(await reportOf(RULE, withConfig(null))).toEqual([]);
  });

  it("accepts an exception with a known rule, a path and a reason", async () => {
    const pkg = withConfig({
      exceptions: [{ rule: "tree/registered", path: "docs", reason: "Why." }],
    });

    expect(await reportOf(RULE, pkg)).toEqual([]);
  });

  it("reports a config without an exceptions array", async () => {
    expect(await reportOf(RULE, withConfig({}))).toEqual([
      "guardrails.config.mjs (no exceptions array)",
    ]);
  });

  it.each([
    ["no reason", { rule: "tree/registered", path: "docs" }],
    ["a blank reason", { rule: "tree/registered", path: "docs", reason: "  " }],
    ["an unknown rule", { rule: "tree/nope", path: "docs", reason: "Why." }],
    ["no path", { rule: "tree/registered", reason: "Why." }],
  ])("reports an exception with %s", async (_, entry) => {
    expect(await reportOf(RULE, withConfig({ exceptions: [entry] }))).toEqual([
      `guardrails.config.mjs (${JSON.stringify(entry)})`,
    ]);
  });

  it("does not apply an invalid exception", async () => {
    const pkg = makeComplete({
      guardrailsConfig: {
        exceptions: [{ rule: "tree/registered", path: "docs" }],
      },
    });
    const files = {
      "agent-files/scripts/release/config.cjs": releaseConfigOf(
        "@ledgerhq/signer-foo",
      ),
    };

    expect(await reportOf("tree/registered", pkg, { files })).toEqual([
      "sample",
      "docs",
    ]);
  });
});
