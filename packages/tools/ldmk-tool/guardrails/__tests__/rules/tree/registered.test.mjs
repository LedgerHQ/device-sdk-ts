import { describe, expect, it } from "vitest";

import { makeComplete, reportOf, REGISTERED } from "../../helpers.mjs";

const RULE = "tree/registered";

const withoutFile = (file) =>
  Object.fromEntries(
    Object.entries(REGISTERED).filter(([path]) => path !== file),
  );

describe(RULE, () => {
  it("accepts a kit registered everywhere", async () => {
    expect(await reportOf(RULE, makeComplete())).toEqual([]);
  });

  it.each([
    ["release", "agent-files/scripts/release/config.cjs"],
    ["sample", "apps/sample/package.json"],
    ["docs", "apps/docs/content/docs/references/signers/foo.mdx"],
  ])("reports a kit missing from %s", async (place, file) => {
    expect(
      await reportOf(RULE, makeComplete(), { files: withoutFile(file) }),
    ).toEqual([place]);
  });

  it("does not take a longer kit name in the release config for this one", async () => {
    const files = {
      ...REGISTERED,
      "agent-files/scripts/release/config.cjs":
        '{ "@ledgerhq/signer-foo-bar": {} }',
    };

    expect(await reportOf(RULE, makeComplete(), { files })).toEqual([
      "release",
    ]);
  });

  it("can be excepted, with a reason", async () => {
    const pkg = makeComplete({
      guardrailsConfig: {
        exceptions: [
          { rule: RULE, path: "docs", reason: "Not documented yet." },
        ],
      },
    });
    const files = withoutFile(
      "apps/docs/content/docs/references/signers/foo.mdx",
    );

    expect(await reportOf(RULE, pkg, { files })).toEqual([]);
  });
});
