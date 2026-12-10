import { type DeviceConfig } from "@ledgerhq/device-mockserver-client";
import { describe } from "vitest";

import { expect, SPECULOS, test } from "../../../fixtures";

const STAX_WITH_XRP: DeviceConfig = {
  name: "Ledger Stax",
  device_type: "stax",
  connectivity_type: "USB",
  firmware_version: "1.10.1",
  apps: [
    { name: "BOLOS", version: "1.10.1" },
    { name: "XRP", version: "2.6.1" },
  ],
  masks: [0x33200000],
};

describe.runIf(SPECULOS)("signer xrp: get app config", () => {
  test("returns the app config from the real XRP app", async ({
    device,
    xrpSigner,
  }) => {
    await device.addAndConnect(STAX_WITH_XRP);

    await xrpSigner.open();
    await xrpSigner.getAppConfig();

    // The emulated app reports the version of the ELF the device config booted.
    const result = await xrpSigner.lastResult<{ version: string }>();
    expect(result.status).toBe("completed");
    expect(result.output?.version).toBe("2.6.1");
  });
});
