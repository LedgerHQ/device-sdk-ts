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

// The desktop spec's native segwit PSBT.
const PSBT =
  "cHNidP8BAFUCAAAAAX+eXMxhwvnk/OF3JlAzfK87khHTMbmNXeenI4Y/BUgXAAAAAAD/////AZBfAQAAAAAAGXapFLHxCTc0LouRAyIautBOku4fCwrtiKwAAAAAAAEAUgIAAAABAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEAAAAAAP////8BoIYBAAAAAAAWABRcYfWSWlbPmcNgVPEFY6agT8j6ZQAAAAABAR+ghgEAAAAAABYAFFxh9ZJaVs+Zw2BU8QVjpqBPyPplIgYD5R3c67/pUtIGZKJipK/a3iyYRYbKsz84JPcP9d842ZgYu2zSF1QAAIAAAACAAAAAgAAAAAAAAAAAAAA=";

// Each press moves to the next review screen, which shows this text.
const REVIEW_SCREENS = [
  "Amount 0.0009 BTC",
  "To 1HDsMRsP5Z89dgNt6",
  "Fees 0.0001 BTC",
  "Sign transaction",
];

describe.runIf(SPECULOS)("signer bitcoin: sign psbt", () => {
  test("signs a native segwit PSBT approved on the device screen", async ({
    device,
    btcSigner,
    speculos,
  }) => {
    const dev = await device.addAndConnect(NANO_X_WITH_BTC);

    await btcSigner.open();
    await btcSigner.signPsbt(PSBT);

    const emulator = speculos(dev);
    await emulator.waitReady();
    await emulator.waitForScreen("Review transaction", { timeoutMs: 60_000 });
    for (const screen of REVIEW_SCREENS) {
      await emulator.buttons().right();
      await emulator.waitForScreen(screen);
    }
    await emulator.buttons().both();

    expect((await btcSigner.lastResult()).status).toBe("completed");
  });
});
