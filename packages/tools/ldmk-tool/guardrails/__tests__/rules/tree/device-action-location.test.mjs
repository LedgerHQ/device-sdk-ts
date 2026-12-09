import { describe, expect, it } from "vitest";

import { makeComplete, reportOf } from "../../helpers.mjs";

const RULE = "tree/device-action-location";
const DA = "src/internal/app-binder/device-action";

const reportOn = (files) => reportOf(RULE, makeComplete({ files }));

describe(RULE, () => {
  it("accepts a device action in its own folder, and factories at the top", async () => {
    expect(
      await reportOn([
        `${DA}/Sign/SignDeviceAction.ts`,
        `${DA}/Sign/types.ts`,
        `${DA}/SignDeviceActionFactory.ts`,
      ]),
    ).toEqual([]);
  });

  it("reports a device action directly in device-action/", async () => {
    expect(await reportOn([`${DA}/SignDeviceAction.ts`])).toEqual([
      `${DA}/SignDeviceAction.ts`,
    ]);
  });

  it("reports a folder without its device action", async () => {
    expect(await reportOn([`${DA}/Sign/types.ts`])).toEqual([
      `${DA}/Sign (no SignDeviceAction.ts)`,
    ]);
  });

  it("reports a device action in another one's folder", async () => {
    expect(
      await reportOn([
        `${DA}/Sign/SignDeviceAction.ts`,
        `${DA}/Sign/OtherDeviceAction.ts`,
      ]),
    ).toEqual([`${DA}/Sign/OtherDeviceAction.ts`]);
  });
});
