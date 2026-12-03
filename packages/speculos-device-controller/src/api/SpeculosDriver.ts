import type { PercentCoordinates } from "@internal/core/types";

import { deviceControllerClientFactory } from "./DeviceController";

type DeviceControllerClient = ReturnType<typeof deviceControllerClientFactory>;
type WaitOptions = { timeoutMs?: number; intervalMs?: number };

export type SpeculosInstance = { speculos_url: string; model: string };

export type SpeculosDriverOptions = {
  /** Identifies the device in logs and errors. */
  deviceId: string;
  /** Returns the emulator behind the device, or throws while it is not provisioned yet. */
  getInstance: () => Promise<SpeculosInstance>;
  /** Receives each screenshot taken, `name` being unique within the driver. */
  onScreenshot?: (png: Uint8Array, name: string) => Promise<void> | void;
  /** How long `waitReady` waits for the emulator to be provisioned. */
  waitReadyTimeoutMs?: number;
  /** How many times `approveSigning` checks for the review to start. */
  waitForReviewAttempts?: number;
  /** Deadline of every request sent to the emulator, body included. */
  requestTimeoutMs?: number;
};

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

// Transaction-review navigation tuning (mirrors clear-signing-tester).
const REVIEW_MAX_STEPS = 30;
const REVIEW_STEP_DELAY_MS = 1_500;
const WAIT_FOR_REVIEW_DELAY_MS = 1_500;
const SIGN_HOLD_MS = { stax: 5_000, flex: 15_000 } as const;
const SETTINGS_NAV_DELAY_MS = 1_000;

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
// Confirmation banner shown for a moment after "Yes, enable"; it dismisses
// itself, so a tap on it can land on the review's first page and skip it.
const TX_CHECK_ENABLED_BANNER = /^transaction check\s+enabled$/i;

const includesAny = (text: string, markers: string[]): boolean => {
  const lower = text.toLowerCase();
  return markers.some((marker) => lower.includes(marker));
};

/**
 * Drives the live Speculos emulator backing a device (screen + buttons) and
 * surfaces what is on screen for debugging:
 *  - logs the on-screen text as it changes,
 *  - exposes screen-aware waits (`/events?currentscreenonly=true`),
 *  - captures screenshots (`/screenshot`), handed to `onScreenshot`.
 *
 * The emulator is discovered through `getInstance` (the mock server's
 * `GET /devices/:id/speculos`); control then targets the emulator directly.
 */
export class SpeculosDriver {
  private controller?: DeviceControllerClient;
  private model = "";
  private speculosUrl = "";
  private readonly label: string;
  private readonly waitReadyTimeoutMs: number;
  private readonly waitForReviewAttempts: number;
  private readonly requestTimeoutMs: number;
  private screenPoll?: ReturnType<typeof setInterval>;
  private lastLoggedScreen = "";
  private shotCounter = 0;

  constructor(private readonly options: SpeculosDriverOptions) {
    this.label = options.deviceId.slice(0, 8);
    this.waitReadyTimeoutMs = options.waitReadyTimeoutMs ?? 90_000;
    this.waitForReviewAttempts = options.waitForReviewAttempts ?? 8;
    this.requestTimeoutMs = options.requestTimeoutMs ?? 10_000;
  }

  /**
   * Wait until the device's Speculos instance is provisioned (opening an app is
   * slow), build the controller and start logging the screen.
   */
  async waitReady({
    timeoutMs = this.waitReadyTimeoutMs,
    intervalMs = 1_000,
  }: WaitOptions = {}): Promise<void> {
    const deadline = Date.now() + timeoutMs;
    for (;;) {
      try {
        const instance = await this.options.getInstance();
        this.speculosUrl = instance.speculos_url.replace(/\/+$/, "");
        this.controller = deviceControllerClientFactory(this.speculosUrl);
        this.model = instance.model.toLowerCase();
        this.startScreenLog();
        return;
      } catch (error) {
        if (Date.now() >= deadline) {
          throw new Error(
            `Speculos instance for ${this.options.deviceId} not ready within timeout: ${String(error)}`,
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
      return await this.request(
        `${this.speculosUrl}/events?currentscreenonly=true`,
        "application/json",
        async (response) => {
          if (!response.ok) return "";
          const json = (await response.json()) as {
            events?: { text?: string }[];
          };
          return (json.events ?? [])
            .map((event) => event.text ?? "")
            .join(" ")
            .trim();
        },
      );
    } catch {
      return "";
    }
  }

  /** Poll until the current screen text matches `matcher`, logging each change. */
  async waitForScreen(
    matcher: string | RegExp,
    { timeoutMs = 30_000, intervalMs = 500 }: WaitOptions = {},
  ): Promise<string> {
    // String matchers are treated as case-insensitive substrings rather than
    // being compiled into a RegExp, to avoid ReDoS from non-literal patterns.
    const matches =
      typeof matcher === "string"
        ? (screen: string) =>
            screen.toLowerCase().includes(matcher.toLowerCase())
        : (screen: string) => matcher.test(screen);
    const deadline = Date.now() + timeoutMs;
    let last = "";
    for (;;) {
      const screen = await this.currentScreen();
      if (screen && screen !== last) {
        console.log(`[speculos ${this.label}] screen: ${screen}`);
        last = screen;
      }
      if (matches(screen)) return screen;
      if (Date.now() >= deadline) {
        throw new Error(
          `Speculos screen never matched ${String(matcher)} (last seen: "${last}")`,
        );
      }
      await sleep(intervalMs);
    }
  }

  /** Wait until the device is displaying something (a screen has rendered). */
  async waitForAnyScreen(opts: WaitOptions = {}): Promise<string> {
    return this.waitForScreen(/\S/, opts);
  }

  /** Fetch a PNG screenshot of the current screen, or null on failure. */
  async screenshot(): Promise<Uint8Array | null> {
    if (!this.speculosUrl) return null;
    try {
      return await this.request(
        `${this.speculosUrl}/screenshot`,
        "image/png",
        async (response) =>
          response.ok ? new Uint8Array(await response.arrayBuffer()) : null,
      );
    } catch {
      return null;
    }
  }

  /** Take the current screen and hand it to `onScreenshot`. Never throws. */
  async captureScreenshot(label: string): Promise<void> {
    if (!this.options.onScreenshot) return;
    try {
      const png = await this.screenshot();
      if (!png) return;
      const index = String(this.shotCounter++).padStart(2, "0");
      await this.options.onScreenshot(
        png,
        `speculos-${this.label}-${index}-${label}`,
      );
    } catch {
      // A missing screenshot never fails a test.
    }
  }

  /** Stop the screen log poller. Call on teardown. */
  dispose(): void {
    if (this.screenPoll) {
      clearInterval(this.screenPoll);
      this.screenPoll = undefined;
    }
  }

  /**
   * Log the on-screen text by polling the current screen (one-shot requests -
   * no long-lived connection that would keep the worker alive). Stopped by
   * {@link dispose}.
   */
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
    // Never let the log poller keep the test worker alive.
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

  /**
   * Approve a simple confirmation screen (e.g. verify an address). Waits for the
   * screen to render first, then confirms.
   */
  async approve(): Promise<void> {
    await this.waitForAnyScreen();
    await this.captureScreenshot("approve");
    if (this.isTouch()) {
      await this.touch().sign();
    } else {
      await this.buttons().both();
    }
  }

  /**
   * Approve a signing review (transaction or typed message) on touch devices,
   * mirroring the clear-signing-tester flow: wait for the review to start, page
   * through to the last screen - handling the "continue to blind signing" /
   * "blind signing ahead" screens, and rejecting if blind signing is blocked
   * ("Go to settings") - then hold to sign on the last page. The Transaction
   * Check opt-in is declined unless `enableTransactionCheck` is set. Returns the
   * screens seen during the review.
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

    // 1. Wait until we leave the app home screen (the review has started).
    await this.pollUntil(
      async () => !includesAny(await this.currentScreen(), HOME_MARKERS),
      this.waitForReviewAttempts,
      WAIT_FOR_REVIEW_DELAY_MS,
      "transaction review to start",
    );

    // 2. Page to the last screen, handling the blind-signing screens.
    const screens: string[] = [];
    for (let step = 0; step < REVIEW_MAX_STEPS; step += 1) {
      const screen = await this.currentScreen();
      console.log(`[speculos ${this.label}] review: ${screen}`);
      screens.push(screen);

      await this.captureScreenshot("review");
      if (includesAny(screen, LAST_PAGE_MARKERS)) break;
      if (includesAny(screen, BLIND_BLOCKED_MARKERS)) {
        await touch.reject();
        throw new Error("Blind signing is not enabled on the device");
      }
      if (includesAny(screen, TX_CHECK_MARKERS)) {
        // "Enable Transaction Check?": "Yes, enable" or "Maybe later".
        if (enableTransactionCheck) {
          await touch.mainButton();
        } else {
          await touch.secondaryButton();
        }
      } else if (includesAny(screen, CONTINUE_TO_BLIND_MARKERS)) {
        await touch.continueToBlindSigning();
      } else if (includesAny(screen, BLIND_WARNING_MARKERS)) {
        await touch.acceptBlindSigning();
      } else if (
        screen === "" ||
        includesAny(screen, HOME_MARKERS) ||
        TX_CHECK_ENABLED_BANNER.test(screen.trim())
      ) {
        // Transient idle screen while the host builds clear-signing contexts,
        // or the self-dismissing opt-in banner - wait for the review to
        // (re)appear rather than tapping blindly.
      } else {
        await touch.navigateNext();
      }
      await sleep(REVIEW_STEP_DELAY_MS);
    }

    if (!includesAny(await this.currentScreen(), LAST_PAGE_MARKERS)) {
      throw new Error("Did not reach the sign screen");
    }

    // 3. Hold to sign on the last page.
    await this.captureScreenshot("sign");
    await touch.sign(this.signHoldMs());
    return screens;
  }

  /**
   * Enable blind signing in the app settings (touch devices). Call from the app
   * home screen - e.g. after a first action has opened the app - so the
   * transaction review can proceed without clear-signing context.
   *
   * `toggle` overrides the position of the setting, for an app whose settings
   * page is laid out differently from Ethereum's.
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

  // The deadline covers reading the body: fetch resolves once headers arrive.
  private async request<T>(
    url: string,
    accept: string,
    read: (response: Response) => Promise<T>,
  ): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.requestTimeoutMs);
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
