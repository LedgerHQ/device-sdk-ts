import { type DeviceConfig } from "@ledgerhq/device-mockserver-client";
import { describe } from "vitest";

import { expect, test } from "../../fixtures";

const STAX: DeviceConfig = {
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

const KITS = [
  "Ethereum",
  "Bitcoin",
  "Litecoin",
  "Dogecoin",
  "Solana",
  "Xrp",
  "Contacts",
  "Ledger Wallet",
  "Ledger Keyring Protocol",
];

describe("smoke: signers tab", () => {
  test("loads and builds every SDK kit", async ({ device, signers }) => {
    await device.addAndConnect(STAX);

    await signers.open();

    expect(await signers.kitsStatus()).toEqual(`Built: ${KITS.join(", ")}`);
  });
});
