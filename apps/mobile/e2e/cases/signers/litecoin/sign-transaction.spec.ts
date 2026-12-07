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

    // The app signs ECDSA deterministically (RFC 6979): the desktop's bytes.
    const result = await ltcSigner.lastResult();
    expect(result.status).toBe("completed");
    expect(result.output).toBe(
      "0x0100000001e9a6d6e08286bdb7603613b09d569dbd0132f63999d2030d4f622a9501b05146010000006a473044022070cf3362850ecf3ecec3dbb4a027172c220ede403e87a24b9bcc5cfec54ec4c60220799dfb3cd82fc6a6111cb4da6493d1bacc295d504a769d5c512035dcdf83e00a01210249796ae00817bdc4110ef52ca47bef19ce4434981ed286cd30ab65867251b838ffffffff01c022be1d000000001976a914ba14e4e64c1e23f8b113f1d32d4ec7777e61451488ac00000000",
    );
  });
});
