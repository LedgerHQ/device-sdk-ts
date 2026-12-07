import { type DeviceConfig } from "@ledgerhq/device-mockserver-client";
import { describe } from "vitest";

import { expect, SPECULOS, test } from "../../../fixtures";

const FLEX_WITH_LITECOIN: DeviceConfig = {
  name: "Ledger Flex",
  device_type: "flex",
  connectivity_type: "USB",
  firmware_version: "1.7.0",
  apps: [
    { name: "BOLOS", version: "1.7.0" },
    { name: "Litecoin", version: "2.4.13" },
  ],
  masks: [0x33300000],
};

describe.runIf(SPECULOS)("signer litecoin: get address", () => {
  test("returns the Bech32 address from the Litecoin app", async ({
    device,
    ltcSigner,
  }) => {
    await device.addAndConnect(FLEX_WITH_LITECOIN);

    await ltcSigner.open();
    await ltcSigner.getAddress();

    // The Speculos seed's key at 84'/2'/0'/0/0. The app answers with the
    // uncompressed key: 04, then x, then y.
    const result = await ltcSigner.lastResult<{
      address: string;
      publicKey: string;
      chainCode: string;
    }>();
    expect(result.status).toBe("completed");
    expect(result.output?.address).toBe(
      "ltc1q5r8yracmw27u74lev0he0zuz22tfd6dgdldnxe",
    );
    expect(result.output?.publicKey).toMatch(
      /^0x04217a1a30898af08d4afc46cac681fc2b0a283d6c3ad9b09a7a27d2a2aaf9d336[0-9a-f]{64}$/,
    );
    expect(result.output?.chainCode).toBe(
      "0x5df04e87d504561a2555f2dbd01d6920cc4184ae85f1bf1bd416b6a1a2dcb232",
    );
  });
});
