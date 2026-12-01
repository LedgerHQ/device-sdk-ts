import { type DeviceConfig } from "@ledgerhq/device-mockserver-client";
import { describe } from "vitest";

import { expect, SPECULOS, test } from "../../../fixtures";

const FLEX_WITH_ETH: DeviceConfig = {
  name: "Ledger Flex",
  device_type: "flex",
  connectivity_type: "USB",
  firmware_version: "1.7.0",
  apps: [
    { name: "BOLOS", version: "1.7.0" },
    { name: "Ethereum", version: "1.24.0" },
  ],
  masks: [0x33300000],
};

// The desktop spec's Lido stETH approve: clear-signed with its ERC-7730
// descriptor, and simulated by the Transaction Check backend.
const LIDO_APPROVE =
  "0x02f86d015b8405f5e100840fa6f5408301941594ae7ab96520de3a18e5e111b5eaab095312d7fe8480b844095ea7b3000000000000000000000000111111125421ca6dc452d289314280a0f8842a65ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffc0";

const CLEAR_SIGNED_VERDICT = "No threat detected by Transaction Check.";

describe.runIf(SPECULOS)(
  "signer ethereum: sign transaction with Transaction Check",
  () => {
    test("clear signs a transaction with the Transaction Check enabled", async ({
      device,
      ethSigner,
      speculos,
    }) => {
      const dev = await device.addAndConnect(FLEX_WITH_ETH);

      // Blind signing stays off: if clear signing failed, the signer would
      // quietly fall back to a blind signature and the case would still pass.
      await ethSigner.open();
      await ethSigner.signTransaction(LIDO_APPROVE);

      const emulator = speculos(dev);
      await emulator.waitReady();
      const screens = await emulator.approveSigning({
        enableTransactionCheck: true,
      });

      // Clear signing worked: a blind signature has no such review.
      const review = screens.join(" ").replace(/\s+/g, " ");
      expect(review).toContain("Interaction with LIDO_Staked_ETH");

      // The opt-in shows whatever happens: only the verdict proves the check ran.
      // Without a valid origin token it's unavailable, as in a local run.
      if (process.env["GATING_TOKEN"]) {
        expect(review).toContain(CLEAR_SIGNED_VERDICT);
      }
      expect((await ethSigner.lastResult()).status).toBe("completed");
    });
  },
);
