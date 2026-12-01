import { type DeviceConfig } from "@ledgerhq/device-mockserver-client";
import { describe } from "vitest";

import { expect, SPECULOS, test } from "../../../fixtures";

const STAX_WITH_SOLANA: DeviceConfig = {
  name: "Ledger Stax",
  device_type: "stax",
  connectivity_type: "USB",
  firmware_version: "1.10.1",
  apps: [
    { name: "BOLOS", version: "1.10.1" },
    { name: "Solana", version: "1.16.1" },
  ],
  masks: [0x33200000],
};

describe.runIf(SPECULOS)("signer solana: get address", () => {
  test("returns the address for the default derivation path", async ({
    device,
    solSigner,
  }) => {
    await device.addAndConnect(STAX_WITH_SOLANA);

    await solSigner.open();
    await solSigner.getAddress();

    expect((await solSigner.lastResult()).status).toBe("completed");
  });
});
