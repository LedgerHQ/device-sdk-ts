import { type DeviceConfig } from "@ledgerhq/device-mockserver-client";
import { describe } from "vitest";

import { expect, SPECULOS, test } from "../../../fixtures";

const STAX_WITH_ETH: DeviceConfig = {
  name: "Ledger Stax",
  device_type: "stax",
  connectivity_type: "USB",
  firmware_version: "1.9.1",
  apps: [
    { name: "BOLOS", version: "1.9.1" },
    { name: "Ethereum", version: "1.22.0" },
  ],
  masks: [0x33200000],
};

describe.runIf(SPECULOS)("signer ethereum: sign message", () => {
  test("signs a personal message approved on the device screen", async ({
    device,
    ethSigner,
    speculos,
  }) => {
    const dev = await device.addAndConnect(STAX_WITH_ETH);

    await ethSigner.open();
    await ethSigner.signMessage();

    const emulator = speculos(dev);
    await emulator.waitReady();
    await emulator.approveSigning();

    // Deterministic for the Speculos seed, 44'/60'/0'/0/0 and "Hello World".
    const result = await ethSigner.lastResult();
    expect(result.status).toBe("completed");
    expect(result.output).toEqual({
      v: 27,
      r: "0xc9548a24ec4745fe21fd1c235e0816066960f96240ecd5f2213adc5070c53694",
      s: "0x4bbeb002000d4c8c9a49f171e2cd368217d1555ad4fce563514f0243f6c24e3a",
    });
  });
});
