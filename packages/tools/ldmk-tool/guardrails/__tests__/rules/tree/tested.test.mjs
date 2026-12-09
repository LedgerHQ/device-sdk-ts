import { describe, expect, it } from "vitest";

import { KIT, makeComplete, reportOf } from "../../helpers.mjs";

const RULE = "tree/tested";
const COMMAND = "src/internal/app-binder/command/GetAddressCommand.ts";

describe(RULE, () => {
  it("reports an added command without a test", async () => {
    const pkg = makeComplete({ files: [COMMAND] });

    expect(
      await reportOf(RULE, pkg, { addedFiles: [`${KIT}/${COMMAND}`] }),
    ).toEqual([COMMAND]);
  });

  it("accepts an added command with its test", async () => {
    const pkg = makeComplete({
      files: [COMMAND, COMMAND.replace(".ts", ".test.ts")],
    });

    expect(
      await reportOf(RULE, pkg, { addedFiles: [`${KIT}/${COMMAND}`] }),
    ).toEqual([]);
  });

  it("skips files that were already there", async () => {
    const pkg = makeComplete({ files: [COMMAND] });

    expect(await reportOf(RULE, pkg, { addedFiles: [] })).toEqual([]);
  });

  it("checks nothing without a base to compare with", async () => {
    const pkg = makeComplete({ files: [COMMAND] });

    expect(await reportOf(RULE, pkg, { addedFiles: null })).toEqual([]);
  });

  it("skips added files of other kinds", async () => {
    const helper = "src/internal/app-binder/command/utils/apdu.ts";
    const pkg = makeComplete({ files: [helper] });

    expect(
      await reportOf(RULE, pkg, { addedFiles: [`${KIT}/${helper}`] }),
    ).toEqual([]);
  });
});
