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

    // Deterministic (RFC 6979) for the Speculos seed.
    const result = await btcSigner.lastResult();
    expect(result.status).toBe("completed");
    expect(result.output).toEqual([
      {
        inputIndex: 0,
        signature:
          "0x3044022015279b529fc7a35366863775809ce4aa73a13bb7bcb345649b7c2c677128ccc702202d4af447647414e3e67d7ef0bc3008c6503df991e193a25b3b722bcd16803b4b01",
        pubkey:
          "0x03e51ddcebbfe952d20664a262a4afdade2c984586cab33f3824f70ff5df38d998",
      },
    ]);
  });
});
