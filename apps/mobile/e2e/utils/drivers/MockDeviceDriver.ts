import {
  type Device,
  type DeviceConfig,
  type MockClient,
  type MockConfig,
} from "@ledgerhq/device-mockserver-client";

import { runFlow } from "../maestro";

/**
 * Drives the mocked device: attaching it to the session, giving it APDU mocks
 * and connecting to it from the app.
 */
export class MockDeviceDriver {
  constructor(
    private readonly client: MockClient,
    private readonly serverUrl: string,
    private readonly disablePolling: boolean,
  ) {}

  add(config: DeviceConfig): Promise<Device> {
    return this.client.addDevice(config);
  }

  async addMocks(device: Device, mocks: MockConfig[]): Promise<void> {
    for (const mock of mocks) {
      await this.client.addMock(device.id, mock);
    }
  }

  /** Launches the app on the session and connects to `device`. */
  async connect(device: Device): Promise<void> {
    await runFlow("connect", {
      MOCK_SERVER_URL: this.serverUrl,
      TOKEN: this.client.getToken() ?? "",
      DEVICE_NAME: device.name,
      DISABLE_POLLING: String(this.disablePolling),
    });
  }

  async addAndConnect(config: DeviceConfig): Promise<Device> {
    const device = await this.add(config);
    await this.connect(device);
    return device;
  }
}
