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

const WALLET_TYPES = ["Legacy", "Nested Segwit", "Native Segwit", "Taproot"];

describe.runIf(SPECULOS)("signer bitcoin: get wallet address", () => {
  for (const walletType of WALLET_TYPES) {
    test(`returns the first ${walletType} receive address`, async ({
      device,
      btcSigner,
    }) => {
      await device.addAndConnect(NANO_X_WITH_BTC);

      await btcSigner.open();
      await btcSigner.getWalletAddress(walletType);

      expect((await btcSigner.lastResult()).status).toBe("completed");
    });
  }
});
