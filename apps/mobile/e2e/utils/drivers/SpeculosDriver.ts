import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { type MockClient } from "@ledgerhq/device-mockserver-client";
import { SpeculosDriver as BaseSpeculosDriver } from "@ledgerhq/speculos-device-controller";

const OUT_DIR = path.join(__dirname, "..", "..", "out");

/**
 * The shared Speculos driver, saving its screenshots to e2e/out. The review may
 * start up to 60s after the action is sent, as the desktop specs wait for it
 * before calling approveSigning.
 */
export class SpeculosDriver extends BaseSpeculosDriver {
  constructor(client: MockClient, deviceId: string, testName: string) {
    super({
      deviceId,
      getInstance: () => client.getSpeculos(deviceId),
      onScreenshot: async (png, name) => {
        await mkdir(OUT_DIR, { recursive: true });
        await writeFile(
          path.join(
            OUT_DIR,
            `${`${testName}-${name}`.replace(/[^\w.-]+/g, "_")}.png`,
          ),
          png,
        );
      },
      waitReadyTimeoutMs: 150_000,
      waitForReviewAttempts: 40,
    });
  }

  /** Polls until the screen contains `text` (case-insensitive). */
  waitForText(
    text: string,
    { timeoutMs = 60_000, intervalMs = 500 } = {},
  ): Promise<string> {
    return this.waitForScreen(text, { timeoutMs, intervalMs });
  }
}
