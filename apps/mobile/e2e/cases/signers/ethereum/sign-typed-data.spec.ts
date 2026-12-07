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

describe.runIf(SPECULOS)("signer ethereum: sign typed message", () => {
  test("signs an EIP-712 message approved on the device screen", async ({
    device,
    ethSigner,
    speculos,
  }) => {
    const dev = await device.addAndConnect(STAX_WITH_ETH);

    // Get address opens the app, so blind signing can be enabled in its
    // settings: the review would otherwise be blocked without a CAL context.
    const emulator = speculos(dev);
    await ethSigner.open();
    await ethSigner.getAddress();
    expect((await ethSigner.lastResult()).status).toBe("completed");
    await emulator.waitReady();
    await emulator.enableBlindSigning();

    // The tab's default message is the desktop spec's USDC permit.
    await ethSigner.open();
    await ethSigner.signTypedMessage();
    await emulator.approveSigning();

    const result = await ethSigner.lastResult<{
      r: string;
      s: string;
      v: number;
    }>();
    expect(result.status).toBe("completed");
    expect(result.output?.r).toMatch(/^0x[0-9a-f]{64}$/);
    expect(result.output?.s).toMatch(/^0x[0-9a-f]{64}$/);
    expect(typeof result.output?.v).toBe("number");
  });
});
