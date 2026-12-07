import { type DeviceConfig } from "@ledgerhq/device-mockserver-client";
import { describe } from "vitest";

import { expect, test } from "../../../fixtures";

const STAX: DeviceConfig = {
  name: "Ledger Stax",
  device_type: "stax",
  connectivity_type: "USB",
  firmware_version: "1.9.1",
  apps: [{ name: "BOLOS", version: "1.9.1" }],
  masks: [0x33200000],
};

// The mock server simulates the custom lock screen: no Speculos needed.
describe("device action: custom lock screen", () => {
  // The actions check the device status through device-session polling, so
  // keep the refresher on.
  test.scoped({ disablePolling: false });

  test("reports no custom lock screen on an empty device", async ({
    device,
    ledgerWallet,
  }) => {
    await device.addAndConnect(STAX);

    await ledgerWallet.open();
    await ledgerWallet.getCustomLockScreenInfo();

    expect((await ledgerWallet.lastResult()).status).toBe("completed");
  });
});
