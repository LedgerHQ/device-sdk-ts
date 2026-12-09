import { describe, expect, it } from "vitest";

import {
  importOf,
  lintBase,
  lintKit,
  lintTransport,
  ruleIds,
} from "../lint.js";

const RULE = "deps/no-deep";
const DEEP = importOf("@ledgerhq/device-management-kit/lib/x");

describe(RULE, () => {
  it("reports a deep import of a @ledgerhq package", async () => {
    expect(ruleIds(await lintKit(DEEP))).toContain(RULE);
    expect(ruleIds(await lintTransport(DEEP))).toContain(RULE);
  });

  it("checks test files too", async () => {
    expect(ruleIds(await lintKit(DEEP, "src/a.test.ts"))).toContain(RULE);
  });

  it.each(["@ledgerhq/device-management-kit", "rxjs/operators"])(
    "accepts %s",
    async (source) => {
      expect(ruleIds(await lintKit(importOf(source)))).not.toContain(RULE);
    },
  );

  it("is only in the presets", async () => {
    expect(ruleIds(await lintBase(DEEP))).not.toContain(RULE);
  });
});
