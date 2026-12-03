import { type MockClient } from "@ledgerhq/device-mockserver-client";
import { SpeculosDriver as BaseSpeculosDriver } from "@ledgerhq/speculos-device-controller";
import { type TestInfo } from "@playwright/test";

/** The shared Speculos driver, attaching its screenshots to the Playwright report. */
export class SpeculosDriver extends BaseSpeculosDriver {
  constructor(client: MockClient, deviceId: string, testInfo?: TestInfo) {
    super({
      deviceId,
      getInstance: () => client.getSpeculos(deviceId),
      onScreenshot: async (png, name) => {
        await testInfo?.attach(`${name}.png`, {
          // Playwright's attach body only accepts string | Buffer; this is
          // Node-only test code, so wrap the Uint8Array in a Buffer here.
          // eslint-disable-next-line no-restricted-globals
          body: Buffer.from(png),
          contentType: "image/png",
        });
      },
    });
  }
}
