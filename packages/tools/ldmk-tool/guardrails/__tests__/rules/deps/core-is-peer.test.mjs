import { describe, expect, it } from "vitest";

import { makeComplete, makePackage, reportOf } from "../../helpers.mjs";

const RULE = "deps/core-is-peer";
const CORE = "@ledgerhq/device-management-kit";

describe(RULE, () => {
  it("reports the core in dependencies", async () => {
    const pkg = makeComplete({ manifest: { dependencies: { [CORE]: "1" } } });

    expect(await reportOf(RULE, pkg)).toEqual([
      `package.json#${CORE} (in dependencies)`,
    ]);
  });

  it("reports a peer core without a dev copy", async () => {
    const pkg = makeComplete({ manifest: { devDependencies: {} } });

    expect(await reportOf(RULE, pkg)).toEqual([
      `package.json#${CORE} (peer, but not in devDependencies)`,
    ]);
  });

  it("accepts a package without the core", async () => {
    const pkg = makePackage({
      dir: "packages/foo",
      manifest: { peerDependencies: {}, devDependencies: {} },
    });

    expect(await reportOf(RULE, pkg)).toEqual([]);
  });

  it("skips apps", async () => {
    const pkg = makePackage({
      dir: "apps/sample",
      manifest: { dependencies: { [CORE]: "1" } },
    });

    expect(await reportOf(RULE, pkg)).toEqual([]);
  });
});
