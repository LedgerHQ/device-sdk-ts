import { type Device, MockClient } from "@ledgerhq/device-mockserver-client";
import { expect, test as base } from "vitest";

import { BtcLegacySignerDriver } from "./utils/drivers/BtcLegacySignerDriver";
import { BtcSignerDriver } from "./utils/drivers/BtcSignerDriver";
import { DeviceActionsDriver } from "./utils/drivers/DeviceActionsDriver";
import { EthSignerDriver } from "./utils/drivers/EthSignerDriver";
import { LedgerWalletDriver } from "./utils/drivers/LedgerWalletDriver";
import { MockDeviceDriver } from "./utils/drivers/MockDeviceDriver";
import { SignersDriver } from "./utils/drivers/SignersDriver";
import { SolSignerDriver } from "./utils/drivers/SolSignerDriver";
import { SpeculosDriver } from "./utils/drivers/SpeculosDriver";
import { XrpSignerDriver } from "./utils/drivers/XrpSignerDriver";
import { HarnessServer } from "./utils/harnessServer";
import { startLogcat } from "./utils/logcat";

const MOCK_SERVER_URL =
  process.env["MOCK_SERVER_URL"] ?? "http://localhost:9752";

/**
 * Whether the cases driving a live Speculos run (`describe.runIf(SPECULOS)`).
 * Set it only when the mock server proxies to Speculinho (no `SPECULINHO_URL=`)
 * and this machine reaches the Speculos instances directly, as the driver
 * talks to them.
 */
export const SPECULOS = process.env["SPECULOS"] === "1";

type Fixtures = {
  /**
   * Connect with the session polling off (default: true), so its APDUs don't
   * interleave with the flow's. Override with
   * `test.scoped({ disablePolling: false })`.
   */
  disablePolling: boolean;
  /** Fails the test when the app reports a runtime error in logcat. */
  runtimeErrors: void;
  /** Serves the origin token to the app and takes back what Maestro reads. */
  harness: HarnessServer;
  mockClient: MockClient;
  device: MockDeviceDriver;
  deviceActions: DeviceActionsDriver;
  signers: SignersDriver;
  ethSigner: EthSignerDriver;
  solSigner: SolSignerDriver;
  btcSigner: BtcSignerDriver;
  ltcSigner: BtcLegacySignerDriver;
  dogeSigner: BtcLegacySignerDriver;
  xrpSigner: XrpSignerDriver;
  ledgerWallet: LedgerWalletDriver;
  /** Builds a driver for the Speculos of a connected device (app opened). */
  speculos: (device: Device) => SpeculosDriver;
};

// Test names repeat across kits, and a retry would overwrite the failed
// attempt's files.
const artifactName = (task: {
  name: string;
  suite?: { name: string };
  result?: { retryCount?: number };
}) => `${task.suite?.name ?? ""} ${task.name} #${task.result?.retryCount ?? 0}`;

/** Vitest test with the desktop sample's fixtures, driving the app with Maestro. */
export const test = base.extend<Fixtures>({
  disablePolling: true,
  runtimeErrors: [
    async ({ task }, use) => {
      const stopLogcat = await startLogcat(artifactName(task));
      await use();
      const { errors, tripwireReady } = await stopLogcat();
      expect(errors, "runtime errors reported by the app").toEqual([]);
      expect(
        tripwireReady,
        "the app installed its runtime error tripwire",
      ).toBe(true);
    },
    { auto: true },
  ],
  // eslint-disable-next-line no-empty-pattern
  harness: async ({}, use) => {
    const harness = new HarnessServer();
    await harness.listen();
    await use(harness);
    await harness.close();
  },
  // eslint-disable-next-line no-empty-pattern
  mockClient: async ({}, use) => {
    const client = new MockClient(MOCK_SERVER_URL, { timeoutMs: 60_000 });
    await client.authenticate();
    await use(client);
    // A cleanup that throws skips the next ones, which would leave the harness
    // port bound for every later case.
    await client.disposeSession().catch((error: unknown) => {
      console.warn("Could not dispose the mock server session:", error);
    });
  },
  device: async ({ mockClient, disablePolling }, use) => {
    await use(
      new MockDeviceDriver(mockClient, MOCK_SERVER_URL, disablePolling),
    );
  },
  deviceActions: async ({ harness }, use) => {
    await use(new DeviceActionsDriver(harness));
  },
  signers: async ({ harness }, use) => {
    await use(new SignersDriver(harness));
  },
  ethSigner: async ({ harness }, use) => {
    await use(new EthSignerDriver(harness));
  },
  solSigner: async ({ harness }, use) => {
    await use(new SolSignerDriver(harness));
  },
  btcSigner: async ({ harness }, use) => {
    await use(new BtcSignerDriver(harness));
  },
  ltcSigner: async ({ harness }, use) => {
    await use(new BtcLegacySignerDriver(harness, "Litecoin"));
  },
  dogeSigner: async ({ harness }, use) => {
    await use(new BtcLegacySignerDriver(harness, "Dogecoin"));
  },
  xrpSigner: async ({ harness }, use) => {
    await use(new XrpSignerDriver(harness));
  },
  ledgerWallet: async ({ harness }, use) => {
    await use(new LedgerWalletDriver(harness));
  },
  speculos: async ({ mockClient, task }, use) => {
    const drivers: SpeculosDriver[] = [];
    await use((device: Device) => {
      const driver = new SpeculosDriver(
        mockClient,
        device.id,
        artifactName(task),
      );
      drivers.push(driver);
      return driver;
    });
    for (const driver of drivers) {
      await driver.captureScreenshot("final");
      driver.dispose();
    }
  },
});

export { expect } from "vitest";
