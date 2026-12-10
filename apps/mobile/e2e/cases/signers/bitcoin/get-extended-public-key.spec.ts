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

describe.runIf(SPECULOS)("signer bitcoin: get extended public key", () => {
  test("returns an extended public key with default inputs", async ({
    device,
    btcSigner,
  }) => {
    await device.addAndConnect(NANO_X_WITH_BTC);

    await btcSigner.open();
    await btcSigner.getExtendedPublicKey();

    const result = await btcSigner.lastResult<{ extendedPublicKey: string }>();
    expect(result.status).toBe("completed");
    expect(result.output?.extendedPublicKey).toMatch(
      /^xpub[1-9A-HJ-NP-Za-km-z]+$/,
    );
  });
});
