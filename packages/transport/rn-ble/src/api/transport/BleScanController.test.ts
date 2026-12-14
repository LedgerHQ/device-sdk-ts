import { type Device } from "react-native-ble-plx";
import { type LoggerPublisherService } from "@ledgerhq/device-management-kit";
import { type Subscription } from "rxjs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  ANDROID_SCAN_START_LIMIT,
  ANDROID_SCAN_START_MARGIN,
  ANDROID_SCAN_START_WINDOW,
  SCAN_STOP_DELAY,
} from "@api/model/Const";

import { BleScanController, type ScannedDevice } from "./BleScanController";

vi.mock("react-native-ble-plx", () => ({}));

type ScanCallback = (error: unknown, device: Partial<Device> | null) => void;

const logger: LoggerPublisherService = {
  error: vi.fn(),
  warn: vi.fn(),
  info: vi.fn(),
  debug: vi.fn(),
  subscribers: [],
};

/** The error that react-native-ble-plx sends for the Android scan throttle. */
const SCAN_THROTTLE_ERROR = {
  errorCode: 600,
  message: "Cannot start scanning operation",
  reason:
    "Undocumented scan throttle (code 2147483646), suggested retry date is Mon Dec 14 15:58:43 GMT+01:00 2026",
};

function setup({ limitScanStarts = true } = {}) {
  const scanCallbacks: ScanCallback[] = [];
  const manager = {
    startDeviceScan: vi
      .fn()
      .mockImplementation(
        (_uuids: string[], _options: unknown, callback: ScanCallback) => {
          scanCallbacks.push(callback);
          return Promise.resolve();
        },
      ),
    stopDeviceScan: vi.fn().mockResolvedValue(undefined),
  };
  const controller = new BleScanController({
    manager: manager as never,
    serviceUuids: () => ["ledgerId"],
    logger,
    limitScanStarts,
    updateThrottleMs: 1000,
  });
  const lastScanCallback = () => scanCallbacks[scanCallbacks.length - 1]!;
  return { controller, manager, lastScanCallback };
}

function listen(controller: BleScanController) {
  const state = {
    emissions: [] as ScannedDevice[][],
    error: undefined as unknown,
  };
  const subscription = controller.devices().subscribe({
    next: (devices) => state.emissions.push(devices),
    error: (error) => {
      state.error = error;
    },
  });
  const lastIds = () =>
    (state.emissions.at(-1) ?? []).map(({ device }) => device.id);
  return { state, subscription, lastIds };
}

/** Pauses and resumes the scan, like a connection does. */
async function connectOnce(controller: BleScanController) {
  const resume = await controller.pause();
  resume();
}

describe("BleScanController", () => {
  let subscriptions: Subscription[] = [];
  const track = <T extends { subscription: Subscription }>(listener: T) => {
    subscriptions.push(listener.subscription);
    return listener;
  };

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    subscriptions.forEach((s) => s.unsubscribe());
    subscriptions = [];
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it("should start the scan with the first listener and send the known devices at once", () => {
    const { controller, manager } = setup();

    const listener = track(listen(controller));

    expect(manager.startDeviceScan).toHaveBeenCalledTimes(1);
    expect(listener.state.emissions).toEqual([[]]);
  });

  it("should give a new listener the known devices without a new scan start", async () => {
    const { controller, manager, lastScanCallback } = setup();
    track(listen(controller));
    lastScanCallback()(null, { id: "A" });

    const second = track(listen(controller));
    await vi.advanceTimersByTimeAsync(0);

    expect(manager.startDeviceScan).toHaveBeenCalledTimes(1);
    expect(second.lastIds()).toEqual(["A"]);
  });

  it("should stop the scan during a pause, and start it again with the known devices after it", async () => {
    const { controller, manager, lastScanCallback } = setup();
    const listener = track(listen(controller));
    lastScanCallback()(null, { id: "A" });

    const resume = await controller.pause();
    expect(manager.stopDeviceScan).toHaveBeenCalledTimes(1);

    resume();
    expect(manager.startDeviceScan).toHaveBeenCalledTimes(2);
    expect(listener.lastIds()).toEqual(["A"]);
  });

  it("should start the scan when the connection ends, for a listener that subscribed during it", async () => {
    const { controller, manager } = setup();
    const resume = await controller.pause();

    const listener = track(listen(controller));
    expect(manager.startDeviceScan).not.toHaveBeenCalled();
    expect(listener.state.emissions).toEqual([[]]);

    resume();
    expect(manager.startDeviceScan).toHaveBeenCalledTimes(1);
  });

  it("should not start the scan when the connection ends if the last listener left during it", async () => {
    const { controller, manager } = setup();
    const listener = listen(controller);
    const resume = await controller.pause();

    listener.subscription.unsubscribe();
    resume();
    await vi.advanceTimersByTimeAsync(SCAN_STOP_DELAY * 2);

    expect(manager.startDeviceScan).toHaveBeenCalledTimes(1);
  });

  it("should keep the scan paused after stop() during a connection", async () => {
    const { controller, manager } = setup();
    const resume = await controller.pause();

    await controller.stop();
    track(listen(controller));
    expect(manager.startDeviceScan).not.toHaveBeenCalled();

    resume();
    expect(manager.startDeviceScan).toHaveBeenCalledTimes(1);
  });

  it("should ignore the results of a scan that is stopped", async () => {
    const { controller, lastScanCallback } = setup();
    const listener = track(listen(controller));
    const oldScanCallback = lastScanCallback();
    await connectOnce(controller);
    await vi.advanceTimersByTimeAsync(1000);

    oldScanCallback(null, { id: "late" });
    oldScanCallback(new Error("late error"), null);
    await vi.advanceTimersByTimeAsync(1000);

    expect(listener.lastIds()).toEqual([]);
    expect(listener.state.error).toBeUndefined();
  });

  it("should stop the scan SCAN_STOP_DELAY after the last listener unsubscribes", async () => {
    const { controller, manager } = setup();
    const listener = listen(controller);

    listener.subscription.unsubscribe();
    await vi.advanceTimersByTimeAsync(SCAN_STOP_DELAY - 1);
    expect(manager.stopDeviceScan).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1);
    expect(manager.stopDeviceScan).toHaveBeenCalledTimes(1);
  });

  describe("Android scan start limit", () => {
    it(`should delay the scan start after ${ANDROID_SCAN_START_LIMIT} starts in ${ANDROID_SCAN_START_WINDOW}ms, and keep the listener stream open`, async () => {
      const { controller, manager, lastScanCallback } = setup();
      const listener = track(listen(controller));
      lastScanCallback()(null, { id: "A" });
      for (let i = 1; i < ANDROID_SCAN_START_LIMIT; i++) {
        await connectOnce(controller);
      }
      expect(manager.startDeviceScan).toHaveBeenCalledTimes(
        ANDROID_SCAN_START_LIMIT,
      );

      // WHEN one more connection ends
      await connectOnce(controller);

      // THEN the scan does not start yet, and the listener keeps its list
      expect(manager.startDeviceScan).toHaveBeenCalledTimes(
        ANDROID_SCAN_START_LIMIT,
      );
      expect(listener.lastIds()).toEqual(["A"]);

      // AND it starts when the oldest start is out of the window
      await vi.advanceTimersByTimeAsync(
        ANDROID_SCAN_START_WINDOW + ANDROID_SCAN_START_MARGIN - 1,
      );
      expect(manager.startDeviceScan).toHaveBeenCalledTimes(
        ANDROID_SCAN_START_LIMIT,
      );
      await vi.advanceTimersByTimeAsync(1);
      expect(manager.startDeviceScan).toHaveBeenCalledTimes(
        ANDROID_SCAN_START_LIMIT + 1,
      );
      expect(listener.state.error).toBeUndefined();
    });

    it("should not start the delayed scan if the last listener unsubscribes before", async () => {
      const { controller, manager } = setup();
      const listener = listen(controller);
      for (let i = 0; i < ANDROID_SCAN_START_LIMIT; i++) {
        await connectOnce(controller);
      }

      listener.subscription.unsubscribe();
      await vi.advanceTimersByTimeAsync(ANDROID_SCAN_START_WINDOW * 2);

      expect(manager.startDeviceScan).toHaveBeenCalledTimes(
        ANDROID_SCAN_START_LIMIT,
      );
    });

    it("should not start the delayed scan during a connection, and start it when the connection ends", async () => {
      const { controller, manager } = setup();
      track(listen(controller));
      for (let i = 0; i < ANDROID_SCAN_START_LIMIT; i++) {
        await connectOnce(controller);
      }
      expect(manager.startDeviceScan).toHaveBeenCalledTimes(
        ANDROID_SCAN_START_LIMIT,
      );

      const resume = await controller.pause();
      await vi.advanceTimersByTimeAsync(ANDROID_SCAN_START_WINDOW * 2);
      expect(manager.startDeviceScan).toHaveBeenCalledTimes(
        ANDROID_SCAN_START_LIMIT,
      );

      resume();
      expect(manager.startDeviceScan).toHaveBeenCalledTimes(
        ANDROID_SCAN_START_LIMIT + 1,
      );
    });

    it("should not limit the scan starts when the limit is off (iOS)", async () => {
      const { controller, manager } = setup({ limitScanStarts: false });
      track(listen(controller));
      for (let i = 0; i < ANDROID_SCAN_START_LIMIT * 2; i++) {
        await connectOnce(controller);
      }

      expect(manager.startDeviceScan).toHaveBeenCalledTimes(
        ANDROID_SCAN_START_LIMIT * 2 + 1,
      );
    });
  });

  describe("scan errors", () => {
    it(`should not send the Android scan throttle error to the listeners, and start the scan again after ${ANDROID_SCAN_START_WINDOW}ms`, async () => {
      const { controller, manager, lastScanCallback } = setup();
      const listener = track(listen(controller));
      lastScanCallback()(null, { id: "A" });

      lastScanCallback()(SCAN_THROTTLE_ERROR, null);

      expect(listener.state.error).toBeUndefined();
      expect(manager.stopDeviceScan).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(ANDROID_SCAN_START_WINDOW - 1);
      expect(manager.startDeviceScan).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(1);
      expect(manager.startDeviceScan).toHaveBeenCalledTimes(2);
      expect(listener.lastIds()).toEqual(["A"]);
    });

    it("should handle the Android scan throttle error when startDeviceScan rejects", async () => {
      const { controller, manager } = setup();
      manager.startDeviceScan.mockRejectedValueOnce(SCAN_THROTTLE_ERROR);
      const listener = track(listen(controller));
      await vi.advanceTimersByTimeAsync(0);

      expect(listener.state.error).toBeUndefined();
      await vi.advanceTimersByTimeAsync(ANDROID_SCAN_START_WINDOW);
      expect(manager.startDeviceScan).toHaveBeenCalledTimes(2);
    });

    it("should stop and not start again after an Android scan throttle error when no listener is left", async () => {
      const { controller, manager, lastScanCallback } = setup();
      const listener = listen(controller);
      listener.subscription.unsubscribe();

      lastScanCallback()(SCAN_THROTTLE_ERROR, null);
      await vi.advanceTimersByTimeAsync(ANDROID_SCAN_START_WINDOW * 2);

      expect(manager.stopDeviceScan).toHaveBeenCalledTimes(1);
      expect(manager.startDeviceScan).toHaveBeenCalledTimes(1);
    });

    it("should send any other scan error to all the listeners, and start a new scan for the next listener", () => {
      const { controller, manager, lastScanCallback } = setup();
      const first = listen(controller);
      const second = listen(controller);
      const scanError = new Error("scan error");

      lastScanCallback()(scanError, null);

      expect(first.state.error).toBe(scanError);
      expect(second.state.error).toBe(scanError);
      expect(manager.stopDeviceScan).toHaveBeenCalledTimes(1);

      const third = track(listen(controller));
      expect(manager.startDeviceScan).toHaveBeenCalledTimes(2);
      expect(third.state.emissions).toEqual([[]]);
    });
  });
});
