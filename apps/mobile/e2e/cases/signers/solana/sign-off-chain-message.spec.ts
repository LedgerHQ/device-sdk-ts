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

describe.runIf(SPECULOS)("signer solana: sign off chain message", () => {
  test("signs a message approved on the device screen", async ({
    device,
    solSigner,
    speculos,
  }) => {
    const dev = await device.addAndConnect(STAX_WITH_SOLANA);

    await solSigner.open();
    await solSigner.signOffChainMessage();

    const emulator = speculos(dev);
    await emulator.waitReady();
    await emulator.approveSigning();

    // The signed V0 envelope of "Hello World", deterministic for the Speculos
    // seed (Ed25519).
    const result = await solSigner.lastResult<{ signature: string }>();
    expect(result.status).toBe("completed");
    expect(result.output?.signature).toBe(
      "CY6Revd3seHcMYfhh2MpHVLmzg97YEvwHFqpzjKMoXrj9gYFjnetUEMm7gnfnwNuToTYKhPCotuG37j4iapGw8FFPnPf7q2QSrQidgvfbkCzweb29cGdWJATcCj6MkpDS82RKa96jKdYBdqYECrBVMABDpSj7vno46A2PGdtzdp5tYnejqXhEB9ihn5GXpPALg4qP353C6Zqb4qMR52opL5wJaw",
    );
  });
});
