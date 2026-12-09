import { describe, expect, it } from "vitest";

import { makeComplete, makePackage, reportOf } from "../../helpers.mjs";

const RULE = "deps/no-public-to-private";

const privatePackage = makePackage({
  dir: "packages/tools/private-tool",
  manifest: { private: true },
});
const workspace = (pkg) => ({ packages: [pkg, privatePackage] });

describe(RULE, () => {
  it.each(["dependencies", "peerDependencies"])(
    "reports a private package in %s",
    async (section) => {
      const pkg = makeComplete({
        manifest: {
          [section]: {
            "@ledgerhq/device-management-kit": "1",
            "@ledgerhq/private-tool": "1",
          },
        },
      });

      expect(await reportOf(RULE, pkg, workspace(pkg))).toEqual([
        "package.json#@ledgerhq/private-tool",
      ]);
    },
  );

  it("accepts a private package in devDependencies", async () => {
    const pkg = makeComplete({
      manifest: {
        devDependencies: {
          "@ledgerhq/device-management-kit": "1",
          "@ledgerhq/private-tool": "1",
        },
      },
    });

    expect(await reportOf(RULE, pkg, workspace(pkg))).toEqual([]);
  });

  it("skips private packages", async () => {
    const pkg = makePackage({
      dir: "packages/tools/other-tool",
      manifest: {
        private: true,
        dependencies: { "@ledgerhq/private-tool": "1" },
      },
    });

    expect(await reportOf(RULE, pkg, workspace(pkg))).toEqual([]);
  });
});
