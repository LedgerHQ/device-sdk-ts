import { MockClient } from "@ledgerhq/device-mockserver-client";
import { expect, test as base } from "vitest";

import { DeviceActionsDriver } from "./utils/drivers/DeviceActionsDriver";
import { EthSignerDriver } from "./utils/drivers/EthSignerDriver";
import { MockDeviceDriver } from "./utils/drivers/MockDeviceDriver";
import { SignersDriver } from "./utils/drivers/SignersDriver";
import { HarnessServer } from "./utils/harnessServer";
import { startLogcat } from "./utils/logcat";

const MOCK_SERVER_URL =
  process.env["MOCK_SERVER_URL"] ?? "http://localhost:9752";

type Fixtures = {
  /**
   * Connect with the session polling off (default: true), so its APDUs don't
   * consume the mocks. Override with `test.scoped({ disablePolling: false })`.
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
    const client = new MockClient(MOCK_SERVER_URL);
    await client.authenticate();
    await use(client);
    await client.disposeSession();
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
});

export { expect } from "vitest";
