import {
  type DeviceConfig,
  type MockConfig,
} from "@ledgerhq/device-mockserver-client";
import { describe } from "vitest";

import { expect, SPECULOS, test } from "../../../fixtures";

const STAX_WITH_ETH: DeviceConfig = {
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

// The desktop spec's native transfer, serialized unsigned.
const NATIVE_TRANSFER =
  "0xeb808504a817c80082520894123456789012345678901234567890123456789087038d7ea4c6800080018080";

// Recorded from the Ethereum app 1.22.0 on Speculos with the default test seed,
// for CI until it can reach Speculinho.
const ETHEREUM_APP_MOCKS: MockConfig[] = [
  // GetAppAndVersion: Ethereum 1.22.0 is open
  {
    prefix: "b001000000",
    response: "0108457468657265756d06312e32322e3001009000",
  },
  // GetAppConfiguration
  { prefix: "e006000000", response: "030116009000" },
  // Web3 Checks opt-in
  { prefix: "e032010000", response: "009000" },
  // GetChallenge
  { prefix: "e020000000", response: "4cb35c969000" },
  // GetAddress 44'/60'/0'/0/0
  {
    prefix: "e002000015058000002c8000003c800000000000000000000000",
    response:
      "410432c3487e2e13594c31110b3489d1d1c364efccdb4f33da5cd8b8bc59d156d754547afcec300ead313eb7db6368aee6778b97b46ece9da5bf914fa647ae501c1128343736303944333245644630433241303436443844314432323638304132463933633738363631629000",
  },
  // SignTransaction of NATIVE_TRANSFER with 44'/60'/0'/0/0
  {
    prefix:
      "e004000041058000002c8000003c800000000000000000000000eb808504a817c80082520894123456789012345678901234567890123456789087038d7ea4c6800080018080",
    response:
      "26e1efe34a50d21592aded657578cd13b2633f4e6d4c9a69c87beb8b7b9f0b4c2816a21f4f34dfa3cfec9de28758b6d73361218eb6d1d5b759d445e05d59afa44c9000",
  },
];

interface SignTransactionOutput {
  r: string;
  s: string;
  v: number;
}

// Both suites get the same signature: Speculos runs the default test seed the
// mocks were recorded with.
const EXPECTED_SIGNATURE = {
  v: 38,
  r: "0xe1efe34a50d21592aded657578cd13b2633f4e6d4c9a69c87beb8b7b9f0b4c28",
  s: "0x16a21f4f34dfa3cfec9de28758b6d73361218eb6d1d5b759d445e05d59afa44c",
};

describe.runIf(SPECULOS)("signer ethereum: sign transaction", () => {
  test("signs a native transfer approved on the device screen", async ({
    device,
    ethSigner,
    speculos,
  }) => {
    const dev = await device.addAndConnect(STAX_WITH_ETH);

    // Get address opens the app, so blind signing can be enabled in its
    // settings: the review would otherwise be blocked without a CAL context.
    const emulator = speculos(dev);
    await ethSigner.open();
    await ethSigner.getAddress();
    expect((await ethSigner.lastResult()).status).toBe("completed");
    await emulator.waitReady();
    await emulator.enableBlindSigning();

    await ethSigner.open();
    await ethSigner.signTransaction(NATIVE_TRANSFER);
    await emulator.approveSigning();

    const result = await ethSigner.lastResult<SignTransactionOutput>();
    expect(result.status).toBe("completed");
    expect(result.output).toEqual(EXPECTED_SIGNATURE);
  });
});

describe.skipIf(SPECULOS)(
  "signer ethereum: sign transaction, with fixed device answers",
  () => {
    test("signs a native transfer", async ({ device, ethSigner }) => {
      const dev = await device.add(STAX_WITH_ETH);
      await device.addMocks(dev, ETHEREUM_APP_MOCKS);
      await device.connect(dev);

      // Get address first, as the desktop spec does before signing.
      await ethSigner.open();
      await ethSigner.getAddress();
      expect((await ethSigner.lastResult()).status).toBe("completed");

      await ethSigner.open();
      await ethSigner.signTransaction(NATIVE_TRANSFER);

      const result = await ethSigner.lastResult<SignTransactionOutput>();
      expect(result.status).toBe("completed");
      expect(result.output).toEqual(EXPECTED_SIGNATURE);
    });
  },
);
