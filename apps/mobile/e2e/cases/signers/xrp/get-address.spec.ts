import { type DeviceConfig } from "@ledgerhq/device-mockserver-client";
import { describe } from "vitest";

import { expect, SPECULOS, test } from "../../../fixtures";

const STAX_WITH_XRP: DeviceConfig = {
  name: "Ledger Stax",
  device_type: "stax",
  connectivity_type: "USB",
  firmware_version: "1.10.1",
  apps: [
    { name: "BOLOS", version: "1.10.1" },
    { name: "XRP", version: "2.6.1" },
  ],
  masks: [0x33200000],
};

describe.runIf(SPECULOS)("signer xrp: get address", () => {
  test("returns the address from the real XRP app", async ({
    device,
    xrpSigner,
  }) => {
    await device.addAndConnect(STAX_WITH_XRP);

    await xrpSigner.open();
    await xrpSigner.getAddress();

    // The Speculos seed's secp256k1 address at 44'/144'/0'/0/0. app-xrp 2.6.1
    // answers with a compressed key.
    const result = await xrpSigner.lastResult<{
      address: string;
      publicKey: string;
      chainCode?: string;
    }>();
    expect(result.status).toBe("completed");
    expect(result.output?.address).toBe("rBxq9sFZKwW1vtiLr2ndBccoFQwtPyiUpA");
    expect(result.output?.publicKey).toMatch(/^0[23][0-9a-f]{64}$/);
    expect(result.output?.chainCode).toBeUndefined();
  });
});
