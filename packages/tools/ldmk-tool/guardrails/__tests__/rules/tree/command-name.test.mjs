import { describe, expect, it } from "vitest";

import { makeComplete, reportOf } from "../../helpers.mjs";

const RULE = "tree/command-name";
const COMMAND = "src/internal/app-binder/command";

describe(RULE, () => {
  it("reports a file directly in command/ that is not a command", async () => {
    const pkg = makeComplete({ files: [`${COMMAND}/apdu.ts`] });

    expect(await reportOf(RULE, pkg)).toEqual([`${COMMAND}/apdu.ts`]);
  });

  it.each([
    `${COMMAND}/GetAddressCommand.ts`,
    `${COMMAND}/utils/apdu.ts`,
    `${COMMAND}/GetAddressCommand.test.ts`,
  ])("accepts %s", async (file) => {
    expect(await reportOf(RULE, makeComplete({ files: [file] }))).toEqual([]);
  });
});
