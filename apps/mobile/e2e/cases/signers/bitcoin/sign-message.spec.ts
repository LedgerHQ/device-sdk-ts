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

    expect((await btcSigner.lastResult()).status).toBe("completed");
  });
});
