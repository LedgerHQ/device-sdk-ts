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

// First receive address of each wallet for the Speculos seed, as the desktop
// spec expects.
const WALLETS = [
  { type: "Legacy", address: "1HDsMRsP5Z89dgNt6s8o3bMHWdHCyoKmPS" },
  { type: "Nested Segwit", address: "3Fy2M6nn8deLNXa4W9hh6htbjC3EcyAtjd" },
  {
    type: "Native Segwit",
    address: "bc1qt3sltyj62m8ensmq2ncs2cax5p8u37n93m9xyy",
  },
  {
    type: "Taproot",
    address: "bc1psdtzmv9qd9ktrh9l6h9fkt2rntyk3tfcj9fkhw258k2qp3730yqq2h92g3",
  },
];

describe.runIf(SPECULOS)("signer bitcoin: get wallet address", () => {
  for (const { type, address } of WALLETS) {
    test(`returns the first ${type} receive address`, async ({
      device,
      btcSigner,
    }) => {
      await device.addAndConnect(NANO_X_WITH_BTC);

      await btcSigner.open();
      await btcSigner.getWalletAddress(type);

      const result = await btcSigner.lastResult<{ address: string }>();
      expect(result.status).toBe("completed");
      expect(result.output?.address).toBe(address);
    });
  }
});
