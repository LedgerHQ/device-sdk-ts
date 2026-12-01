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

    expect((await ethSigner.lastResult()).status).toBe("completed");
  });
});
