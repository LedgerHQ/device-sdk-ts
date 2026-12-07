/* eslint-disable no-restricted-imports */
import { type DeviceConfig } from "@ledgerhq/device-mockserver-client";

import { expect, test } from "../../../fixtures";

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

interface SignMessageOutput {
  r: string;
  s: string;
  v: number;
}

const DERIVATION_PATH = "44'/2'/0'/0/0";

// The expected signatures are the ones the Litecoin app gives for the mock
// server's default Speculos seed. The app signs ECDSA deterministically
// (RFC 6979), so they match exactly.
const SIGNED_MESSAGES = [
  {
    title: "a message that takes two chunks",
    message: "Hello Ledger, sign this message with the legacy Litecoin app.",
    signature: {
      v: 1,
      r: "0xae54c6caa3e152d743b5cbe01907e017fb8fe29ccff8a0f95c5f9e052ff14591",
      s: "0x371b7a915b41cb377bfdb85b0b741ec1e4286c3b59c746ad12a12c382df52947",
    },
  },
  {
    // The device sends r on 31 bytes.
    title: "a message whose signature has a leading zero in r",
    message: "Hello Ledger 75",
    signature: {
      v: 1,
      r: "0x006a221e0a218230ee4e0c366e5aa6d7bf38ccb6c753a591b59d4b085f7c448f",
      s: "0x45da620b27e093dd2752a4d110c93d57a888760ae07096eab633458da5b72034",
    },
  },
];

// Opening the Litecoin app provisions a real Speculos instance through the mock
// server, which alone waits up to 120s for the pod, so the budget is larger.
test.describe("signer litecoin: sign message", { tag: "@speculos" }, () => {
  for (const { title, message, signature } of SIGNED_MESSAGES) {
    test(`signs ${title} approved on the device screen`, async ({
      device,
      ltcSigner,
      speculos,
    }) => {
      test.setTimeout(240_000);

      let dev!: Awaited<ReturnType<typeof device.addAndConnect>>;

      await test.step("Given a connected Flex with the Litecoin app", async () => {
        dev = await device.addAndConnect(FLEX_WITH_LITECOIN);
      });

      await test.step("When the message is submitted for signing", async () => {
        await ltcSigner.open();
        await ltcSigner.signMessage({
          derivationPath: DERIVATION_PATH,
          message,
        });
      });

      await test.step("And the message is approved on the Speculos screen", async () => {
        const emulator = speculos(dev);
        await emulator.waitReady();
        await emulator.approveSigning();
      });

      await test.step("Then the signature is returned with r and s on 32 bytes", async () => {
        const result = await ltcSigner.lastResult<SignMessageOutput>({
          timeout: 150_000,
        });

        expect(result.status).toBe("completed");
        expect(result.output).toEqual(signature);
      });
    });
  }

  test("surfaces the app error when the message is rejected", async ({
    device,
    ltcSigner,
    speculos,
  }) => {
    test.setTimeout(240_000);

    let dev!: Awaited<ReturnType<typeof device.addAndConnect>>;

    await test.step("Given a connected Flex with the Litecoin app", async () => {
      dev = await device.addAndConnect(FLEX_WITH_LITECOIN);
    });

    await test.step("When the message is submitted for signing", async () => {
      await ltcSigner.open();
      await ltcSigner.signMessage({
        derivationPath: DERIVATION_PATH,
        message: SIGNED_MESSAGES[0]!.message,
      });
    });

    await test.step("And the message is rejected on the Speculos screen", async () => {
      const emulator = speculos(dev);
      await emulator.waitReady();
      // The home screen shows first, where the reject spot is "Quit app".
      await expect
        .poll(() => emulator.currentScreen(), { timeout: 60_000 })
        .toContain("Review message");
      // Rejecting takes two taps: "Reject" on the review, then "Yes, reject"
      // on the confirmation it opens.
      await emulator.touch().reject();
      await new Promise((r) => setTimeout(r, 1500));
      await emulator.touch().mainButton();
    });

    await test.step("Then the rejection is surfaced as an app error", async () => {
      const error = await ltcSigner.lastError({ timeout: 150_000 });

      expect(error).toContain("BtcLegacyAppCommandError");
      expect(error).toContain("errorCode: '6985'");
    });
  });
});
