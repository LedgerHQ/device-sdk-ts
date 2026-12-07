import { type DeviceConfig } from "@ledgerhq/device-mockserver-client";
import { describe } from "vitest";

import { expect, SPECULOS, test } from "../../../fixtures";

const NANO_X_WITH_BTC: DeviceConfig = {
  name: "Ledger Nano X",
  device_type: "nanoX",
  connectivity_type: "USB",
  firmware_version: "2.7.1",
  apps: [
    { name: "BOLOS", version: "2.7.1" },
    { name: "Bitcoin", version: "2.4.6" },
  ],
  masks: [0x33000000],
};

describe.runIf(SPECULOS)("signer bitcoin: sign message", () => {
  test("signs a message approved on the device screen", async ({
    device,
    btcSigner,
    speculos,
  }) => {
    const dev = await device.addAndConnect(NANO_X_WITH_BTC);

    await btcSigner.open();
    await btcSigner.signMessage();

    const emulator = speculos(dev);
    await emulator.waitReady();
    await emulator.waitForScreen("Review message", { timeoutMs: 60_000 });
    await emulator.buttons().pressSequence(["right", "right", "right"]);
    await emulator.waitForScreen("Sign message");
    await emulator.buttons().both();

    // Deterministic (RFC 6979) for the Speculos seed, 84'/0'/0' and "Hello World".
    const result = await btcSigner.lastResult();
    expect(result.status).toBe("completed");
    expect(result.output).toEqual({
      v: 32,
      r: "0x794d6463cc8a2783ee9c058b20e045e75471b9d1e1ec0164acd7d88da2b04699",
      s: "0x43a7111a206401d54271468f4396e357ff1f13aa7eb5c9f458bbde8af797d7d5",
    });
  });
});
