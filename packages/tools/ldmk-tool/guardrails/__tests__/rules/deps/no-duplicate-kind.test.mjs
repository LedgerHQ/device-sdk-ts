import { describe, expect, it } from "vitest";

import { makeComplete, reportOf } from "../../helpers.mjs";

const RULE = "deps/no-duplicate-kind";

describe(RULE, () => {
  it("reports a name in dependencies and peerDependencies", async () => {
    const pkg = makeComplete({
      manifest: {
        dependencies: { rxjs: "1" },
        peerDependencies: { rxjs: "1", "@ledgerhq/device-management-kit": "1" },
      },
    });

    expect(await reportOf(RULE, pkg)).toEqual(["package.json#rxjs"]);
  });

  it("accepts a name in peerDependencies and devDependencies", async () => {
    const pkg = makeComplete({
      manifest: {
        peerDependencies: { rxjs: "1", "@ledgerhq/device-management-kit": "1" },
        devDependencies: { rxjs: "1", "@ledgerhq/device-management-kit": "1" },
      },
    });

    expect(await reportOf(RULE, pkg)).toEqual([]);
  });
});
