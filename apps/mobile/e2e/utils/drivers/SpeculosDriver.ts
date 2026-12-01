import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { type MockClient } from "@ledgerhq/device-mockserver-client";
import {
  deviceControllerClientFactory,
  type PercentCoordinates,
} from "@ledgerhq/speculos-device-controller";

// A port of the desktop sample's SpeculosDriver
// (apps/sample/playwright/utils/drivers/SpeculosDriver.ts), saving screenshots
// to e2e/out instead of attaching them to a Playwright report. The review may
// start up to 60s after the action is sent, as the desktop specs wait for it
// before calling approveSigning, and every request to Speculos times out.

type DeviceControllerClient = ReturnType<typeof deviceControllerClientFactory>;
type WaitOptions = { timeoutMs?: number; intervalMs?: number };

const OUT_DIR = path.join(__dirname, "..", "..", "out");

const sleep = (ms: number): Promise<void> =>
  new Promise(resolve => setTimeout(resolve, ms));

// The deadline covers reading the body: fetch resolves once headers arrive.
const fetchWithTimeout = async <T>(
  url: string,
  accept: string,
  read: (response: Response) => Promise<T>,
): Promise<T> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await read(
      await fetch(url, {
        headers: { Accept: accept },
        signal: controller.signal,
      }),
    );
  } finally {
    clearTimeout(timer);
  }
};

// Transaction-review navigation tuning (mirrors clear-signing-tester).
const REVIEW_MAX_STEPS = 30;
const REVIEW_STEP_DELAY_MS = 1_500;
const WAIT_FOR_REVIEW_ATTEMPTS = 40;
const WAIT_FOR_REVIEW_DELAY_MS = 1_500;
const SIGN_HOLD_MS = { stax: 5_000, flex: 15_000 } as const;
const SETTINGS_NAV_DELAY_MS = 1_000;
const REQUEST_TIMEOUT_MS = 10_000;

// Screen text markers (lower-cased substring match), per the eth app screens.
const HOME_MARKERS = [
  "this app enables",
  "app is ready",
  "application is ready",
];
const LAST_PAGE_MARKERS = [
  "hold to sign",
  "sign transaction",
  "sign message",
  "accept and send",
];
const CONTINUE_TO_BLIND_MARKERS = ["continue to blind signing"];
const BLIND_WARNING_MARKERS = ["blind signing ahead"];
const BLIND_BLOCKED_MARKERS = ["go to settings"];
// Web3 Checks opt-in prompt ("Enable Transaction Check?"). Not just
// "transaction check": the review shows the check verdict with those words.
const TX_CHECK_MARKERS = ["enable transaction check"];

const includesAny = (text: string, markers: string[]): boolean => {
  const lower = text.toLowerCase();
  return markers.some(marker => lower.includes(marker));
};

/**
 * Drives the live Speculos emulator backing a device: its screen and buttons.
 * The emulator URL comes from the mock server (`GET /devices/:id/speculos`);
 * control then targets the emulator directly.
 */
export class SpeculosDriver {
  private controller?: DeviceControllerClient;
  private model = "";
  private speculosUrl = "";
  private readonly label: string;
  private screenPoll?: ReturnType<typeof setInterval>;
  private lastLoggedScreen = "";
  private shotCounter = 0;

  constructor(
    private readonly client: MockClient,
    private readonly deviceId: string,
    private readonly testName: string,
  ) {
    this.label = deviceId.slice(0, 8);
  }

  /**
   * Waits until the device's Speculos instance is provisioned (opening an app
   * is slow), then logs the screen as it changes.
   */
  async waitReady({
    timeoutMs = 150_000,
    intervalMs = 1_000,
  }: WaitOptions = {}): Promise<void> {
    const deadline = Date.now() + timeoutMs;
    for (;;) {
      try {
        const instance = await this.client.getSpeculos(this.deviceId);
        this.speculosUrl = instance.speculos_url.replace(/\/+$/, "");
        this.controller = deviceControllerClientFactory(this.speculosUrl);
        this.model = instance.model.toLowerCase();
        this.startScreenLog();
        return;
      } catch (error) {
        if (Date.now() >= deadline) {
          throw new Error(
            `Speculos instance for ${this.deviceId} not ready within timeout: ${String(error)}`,
          );
        }
        await sleep(intervalMs);
      }
    }
  }

  /** Concatenated text of the screen currently displayed. */
  async currentScreen(): Promise<string> {
    if (!this.speculosUrl) return "";
    try {
      return await fetchWithTimeout(
        `${this.speculosUrl}/events?currentscreenonly=true`,
        "application/json",
        async response => {
          if (!response.ok) return "";
          const json = (await response.json()) as {
            events?: { text?: string }[];
          };
          return (json.events ?? [])
            .map(event => event.text ?? "")
            .join(" ")
            .trim();
        },
      );
    } catch {
      return "";
    }
  }

  /** Polls until the screen contains `text` (case-insensitive). */
  async waitForText(
    text: string,
    { timeoutMs = 60_000, intervalMs = 500 }: WaitOptions = {},
  ): Promise<string> {
    const deadline = Date.now() + timeoutMs;
    let last = "";
    for (;;) {
      const screen = await this.currentScreen();
      if (screen.toLowerCase().includes(text.toLowerCase())) return screen;
      if (screen) last = screen;
      if (Date.now() >= deadline) {
        throw new Error(
          `Speculos screen never showed "${text}" (last seen: "${last}")`,
        );
      }
      await sleep(intervalMs);
    }
  }

  /** Waits until the device displays something. */
  async waitForAnyScreen({
    timeoutMs = 30_000,
    intervalMs = 500,
  }: WaitOptions = {}): Promise<string> {
    const deadline = Date.now() + timeoutMs;
    for (;;) {
      const screen = await this.currentScreen();
      if (screen) return screen;
      if (Date.now() >= deadline) {
        throw new Error("Speculos never displayed a screen");
      }
      await sleep(intervalMs);
    }
  }

  /** Saves the current screen to `e2e/out`. */
  async saveScreenshot(label: string): Promise<void> {
    if (!this.speculosUrl) return;
    try {
      const png = await fetchWithTimeout(
        `${this.speculosUrl}/screenshot`,
        "image/png",
        async response =>
          response.ok
            ? new Uint8Array(await response.arrayBuffer())
            : undefined,
      );
      if (!png) return;
      const index = String(this.shotCounter++).padStart(2, "0");
      const name = `${this.testName}-speculos-${this.label}-${index}-${label}`;
      await mkdir(OUT_DIR, { recursive: true });
      await writeFile(
        path.join(OUT_DIR, `${name.replace(/[^\w.-]+/g, "_")}.png`),
        png,
      );
    } catch {
      // A missing screenshot never fails a test.
    }
  }

  /** Stops the screen log. Call on teardown. */
  dispose(): void {
    if (this.screenPoll) {
      clearInterval(this.screenPoll);
      this.screenPoll = undefined;
    }
  }

  private startScreenLog(): void {
    if (this.screenPoll) return;
    this.screenPoll = setInterval(() => {
      void (async () => {
        const screen = await this.currentScreen();
        if (screen && screen !== this.lastLoggedScreen) {
          this.lastLoggedScreen = screen;
          console.log(`[speculos ${this.label}] ${screen}`);
        }
      })();
    }, 700);
    (this.screenPoll as { unref?: () => void }).unref?.();
  }

  /** Low-level button controller (Nano). */
  buttons() {
    return this.ready().buttonFactory();
  }

  /** Low-level touch controller (Stax / Flex). */
  touch() {
    return this.ready().tapFactory(this.model);
  }

  /** Approves a simple confirmation screen, e.g. verifying an address. */
  async approve(): Promise<void> {
    await this.waitForAnyScreen();
    await this.saveScreenshot("approve");
    if (this.isTouch()) {
      await this.touch().sign();
    } else {
      await this.buttons().both();
    }
  }

  /**
   * Approves a signing review, as the clear-signing-tester does: waits for the
   * review, pages to its last screen through the blind-signing screens, then
   * signs. Declines the Transaction Check opt-in unless `enableTransactionCheck`
   * is set. Returns the screens seen.
   */
  async approveSigning({
    enableTransactionCheck = false,
  }: { enableTransactionCheck?: boolean } = {}): Promise<string[]> {
    if (!this.isTouch()) {
      await this.waitForAnyScreen();
      await this.buttons().pressSequence(["right", "right", "both"]);
      return [];
    }

    const touch = this.touch();

    await this.pollUntil(
      async () => !includesAny(await this.currentScreen(), HOME_MARKERS),
      WAIT_FOR_REVIEW_ATTEMPTS,
      WAIT_FOR_REVIEW_DELAY_MS,
      "transaction review to start",
    );

    const screens: string[] = [];
    for (let step = 0; step < REVIEW_MAX_STEPS; step += 1) {
      const screen = await this.currentScreen();
      screens.push(screen);
      if (includesAny(screen, LAST_PAGE_MARKERS)) break;
      if (includesAny(screen, BLIND_BLOCKED_MARKERS)) {
        await touch.reject();
        throw new Error("Blind signing is not enabled on the device");
      }
      if (includesAny(screen, TX_CHECK_MARKERS)) {
        if (enableTransactionCheck) {
          await touch.mainButton();
        } else {
          await touch.secondaryButton();
        }
      } else if (includesAny(screen, CONTINUE_TO_BLIND_MARKERS)) {
        await touch.continueToBlindSigning();
      } else if (includesAny(screen, BLIND_WARNING_MARKERS)) {
        await touch.acceptBlindSigning();
      } else if (screen === "" || includesAny(screen, HOME_MARKERS)) {
        // Transient idle screen while the host builds clear-signing contexts.
      } else {
        await touch.navigateNext();
      }
      await sleep(REVIEW_STEP_DELAY_MS);
    }

    if (!includesAny(await this.currentScreen(), LAST_PAGE_MARKERS)) {
      throw new Error("Did not reach the sign screen");
    }

    await this.saveScreenshot("sign");
    await touch.sign(this.signHoldMs());
    return screens;
  }

  /**
   * Enables blind signing in the app settings (touch devices), from the app
   * home screen. `toggle` is the setting's position, for an app whose settings
   * page differs from Ethereum's.
   */
  async enableBlindSigning(toggle?: PercentCoordinates): Promise<void> {
    if (!this.isTouch()) return;
    await this.waitForAnyScreen();
    const touch = this.touch();
    await touch.enterMenu();
    await sleep(SETTINGS_NAV_DELAY_MS);
    await (toggle
      ? touch.tapQuick(toggle)
      : touch.enableBlindSigningSettings());
    await sleep(SETTINGS_NAV_DELAY_MS);
    await touch.exitMenu();
    await sleep(SETTINGS_NAV_DELAY_MS);
  }

  private isTouch(): boolean {
    return this.model === "stax" || this.model === "flex";
  }

  private signHoldMs(): number {
    return this.model === "flex" ? SIGN_HOLD_MS.flex : SIGN_HOLD_MS.stax;
  }

  private async pollUntil(
    predicate: () => Promise<boolean>,
    attempts: number,
    delayMs: number,
    what: string,
  ): Promise<void> {
    for (let i = 0; i < attempts; i += 1) {
      if (await predicate()) return;
      await sleep(delayMs);
    }
    throw new Error(`Timed out waiting for ${what}`);
  }

  private ready(): DeviceControllerClient {
    if (!this.controller) {
      throw new Error("SpeculosDriver not ready - call waitReady() first");
    }
    return this.controller;
  }
}
