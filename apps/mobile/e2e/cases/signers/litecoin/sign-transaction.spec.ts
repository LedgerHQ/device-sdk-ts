import { type DeviceConfig } from "@ledgerhq/device-mockserver-client";
import { describe } from "vitest";

import { expect, SPECULOS, test } from "../../../fixtures";

const FLEX_WITH_LITECOIN: DeviceConfig = {
  name: "Ledger Flex",
  device_type: "flex",
  connectivity_type: "USB",
  firmware_version: "1.7.0",
  apps: [
    { name: "BOLOS", version: "1.7.0" },
    { name: "Litecoin", version: "2.4.13" },
  ],
  masks: [0x33300000],
};

describe.runIf(SPECULOS)("signer litecoin: sign transaction", () => {
  // The tab's default transaction is the desktop spec's first one.
  test("signs a transaction with one input and one output", async ({
    device,
    ltcSigner,
    speculos,
  }) => {
    const dev = await device.addAndConnect(FLEX_WITH_LITECOIN);

    await ltcSigner.open();
    await ltcSigner.signTransaction();

    const emulator = speculos(dev);
    await emulator.waitReady();
    await emulator.approveSigning();

    expect((await ltcSigner.lastResult()).status).toBe("completed");
  });
});
