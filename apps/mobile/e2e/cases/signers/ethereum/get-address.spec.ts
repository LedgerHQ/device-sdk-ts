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

describe.runIf(SPECULOS)("signer ethereum: get address", () => {
  test("returns an address with default inputs", async ({
    device,
    ethSigner,
  }) => {
    await device.addAndConnect(STAX_WITH_ETH);

    await ethSigner.open();
    await ethSigner.getAddress();

    // The Speculos seed's address at 44'/60'/0'/0/0.
    const result = await ethSigner.lastResult<{ address: string }>();
    expect(result.status).toBe("completed");
    expect(result.output?.address).toBe(
      "0x47609D32EdF0C2A046D8D1D22680A2F93c78661b",
    );
  });
});
