import { type DeviceConfig } from "@ledgerhq/device-mockserver-client";
import { describe } from "vitest";

import { expect, SPECULOS, test } from "../../../fixtures";

const FLEX_WITH_DOGECOIN: DeviceConfig = {
  name: "Ledger Flex",
  device_type: "flex",
  connectivity_type: "USB",
  firmware_version: "1.7.0",
  apps: [
    { name: "BOLOS", version: "1.7.0" },
    { name: "Dogecoin", version: "2.4.13" },
  ],
  masks: [0x33300000],
};

describe.runIf(SPECULOS)("signer dogecoin: sign transaction", () => {
  // The tab's default transaction is the desktop spec's first one.
  test("signs a transaction with one input and one output", async ({
    device,
    dogeSigner,
    speculos,
  }) => {
    const dev = await device.addAndConnect(FLEX_WITH_DOGECOIN);

    await dogeSigner.open();
    await dogeSigner.signTransaction();

    const emulator = speculos(dev);
    await emulator.waitReady();
    await emulator.approveSigning();

    // The app signs ECDSA deterministically (RFC 6979): the desktop's bytes.
    const result = await dogeSigner.lastResult();
    expect(result.status).toBe("completed");
    expect(result.output).toBe(
      "0x0100000001c3e7b0c673220405657d4766e2adc41f7096f7ff65a50be1db2f9a6331ed6683010000006a47304402206d2c8bc536e79945faeb5197f3aec4afd57bc158ff1585c1b3cbd38f9617a5da02207c30ea9450bf4aeb1e6fdc9a0b39b042cac7925aab0a750f2d48157df9f0865a0121024d924f6587fcf74f7ca08771cd8eebddeb314f488d17070f2dcc13f96969aa57ffffffff01805b6d29010000001976a914ba14e4e64c1e23f8b113f1d32d4ec7777e61451488ac00000000",
    );
  });
});
