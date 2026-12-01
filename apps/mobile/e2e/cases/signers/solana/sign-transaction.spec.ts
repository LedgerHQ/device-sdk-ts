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

// The desktop spec's transfer of 0.001 SOL, serialized in base64.
const SOL_TRANSFER =
  "AQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAEDcXvp20rbGUx9dngi9uy2zJiOOkhpBLCXGis0Q6cESQIYbb31+bUL2DJIIA8o2kxuKuEBBsRxSSk/K7T4wdWOGAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAxJrndgN4IFTxep3s6kO0ROug7bEsbx0xxuDkqEvwUusBAgIAAQwCAAAAQEIPAAAAAAA=";

describe.runIf(SPECULOS)("signer solana: sign transaction", () => {
  test("signs a SOL transfer clear-signed on the device screen", async ({
    device,
    solSigner,
    speculos,
  }) => {
    const dev = await device.addAndConnect(STAX_WITH_SOLANA);

    await solSigner.open();
    await solSigner.signTransaction(SOL_TRANSFER);

    const emulator = speculos(dev);
    await emulator.waitReady();
    await emulator.approveSigning();

    expect((await solSigner.lastResult()).status).toBe("completed");
  });
});
