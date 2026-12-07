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

describe.runIf(SPECULOS)("signer litecoin: get extended public key", () => {
  test("returns the xpub of 84'/2'/0' from the Litecoin app", async ({
    device,
    ltcSigner,
  }) => {
    await device.addAndConnect(FLEX_WITH_LITECOIN);

    await ltcSigner.open();
    await ltcSigner.getExtendedPublicKey();

    const result = await ltcSigner.lastResult<{ extendedPublicKey: string }>();
    expect(result.status).toBe("completed");
    expect(result.output?.extendedPublicKey).toBe(
      "Ltub2YjqxJZ2tFm4yqCiWtdvp6AHH2zSNCqD8LyoLWL4AJhBc8NTHTTCCdCiBEnmjHvQ67LtUd63FxqXGgG8PPJrNC65fpBHqSKXZpf85J452uC",
    );
  });
});
