import { describe, expect, it } from "vitest";

import { makeComplete, reportOf } from "../../helpers.mjs";

const RULE = "deps/context-module-kind";
const CM = "@ledgerhq/context-module";

const withContextModule = (sections) =>
  makeComplete({
    manifest: Object.fromEntries(
      Object.entries(sections).map(([section, deps]) => [
        section,
        { ...deps, [CM]: "1" },
      ]),
    ),
  });

describe(RULE, () => {
  it.each([
    [
      "dependencies and devDependencies",
      { dependencies: {}, devDependencies: {} },
    ],
    [
      "dependencies and peerDependencies",
      { dependencies: {}, peerDependencies: {} },
    ],
    ["peerDependencies alone", { peerDependencies: {} }],
  ])("reports %s", async (_, sections) => {
    expect(await reportOf(RULE, withContextModule(sections))).toEqual([
      `package.json#${CM}`,
    ]);
  });

  it.each([
    ["dependencies alone", { dependencies: {} }],
    [
      "peerDependencies and devDependencies",
      { peerDependencies: {}, devDependencies: {} },
    ],
    ["devDependencies alone", { devDependencies: {} }],
  ])("accepts %s", async (_, sections) => {
    expect(await reportOf(RULE, withContextModule(sections))).toEqual([]);
  });
});
