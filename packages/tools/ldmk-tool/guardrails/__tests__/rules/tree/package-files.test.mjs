import { describe, expect, it } from "vitest";

import { KIT, makeComplete, makePackage, reportOf } from "../../helpers.mjs";

const RULE = "tree/package-files";

describe(RULE, () => {
  it("reports a kit without README, script or exports", async () => {
    const complete = makeComplete();
    const scripts = { ...complete.manifest.scripts };
    delete scripts.test;
    const pkg = makePackage({
      dir: KIT,
      manifest: { ...complete.manifest, scripts, exports: undefined },
      files: complete.files.filter((file) => file !== "README.md"),
    });

    expect(await reportOf(RULE, pkg)).toEqual([
      "README.md",
      "package.json#scripts.test",
      "package.json#exports",
    ]);
  });

  it("asks a published package without a role for README and CHANGELOG only", async () => {
    const pkg = makePackage({ dir: "packages/foo" });

    expect(await reportOf(RULE, pkg)).toEqual(["README.md", "CHANGELOG.md"]);
  });

  it("skips a private package without a role", async () => {
    const pkg = makePackage({
      dir: "packages/foo",
      manifest: { private: true },
    });

    expect(await reportOf(RULE, pkg)).toEqual([]);
  });
});
