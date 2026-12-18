import { type Device } from "react-native-ble-plx";
import { type LoggerPublisherService } from "@ledgerhq/device-management-kit";
import { type Subscription } from "rxjs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  ANDROID_SCAN_THROTTLE_RETRY_INTERVAL,
  SCAN_STOP_DELAY,
  SCAN_TICK_INTERVAL,
} from "@api/model/Const";

import {
  BleScanner,
  isScanThrottleError,
  type ScannedDevice,
} from "./BleScanner";

vi.mock("react-native-ble-plx", () => ({
  BleErrorCode: { ScanStartFailed: 600 },
}));

type ScanCallback = (error: unknown, device: Partial<Device> | null) => void;

const logger: LoggerPublisherService = {
  error: vi.fn(),
  warn: vi.fn(),
  info: vi.fn(),
  debug: vi.fn(),
  subscribers: [],
};

const NOW = new Date(2026, 11, 14, 15, 58, 30);

const SCAN_THROTTLE_ERROR = {
  errorCode: 600,
  message: "Cannot start scanning operation",
  reason:
    "Undocumented scan throttle (code 2147483646), suggested retry date is Mon Dec 14 15:58:43 GMT+01:00 2026",
};
const RETRY = ANDROID_SCAN_THROTTLE_RETRY_INTERVAL;

function setup() {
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
  const scanner = new BleScanner({
    manager: manager as never,
    serviceUuids: () => ["ledgerId"],
    logger,
    updateThrottleMs: 1000,
  });
  const lastScanCallback = () => scanCallbacks[scanCallbacks.length - 1]!;
  return { scanner, manager, lastScanCallback };
}

function listen(scanner: BleScanner) {
  const state = {
    emissions: [] as ScannedDevice[][],
    error: undefined as unknown,
  };
  const subscription = scanner.devices().subscribe({
    next: (devices) => state.emissions.push(devices),
    error: (error) => {
      state.error = error;
    },
  });
  const lastIds = () =>
    (state.emissions.at(-1) ?? []).map(({ device }) => device.id);
  return { state, subscription, lastIds };
}

describe("BleScanner", () => {
  let subscriptions: Subscription[] = [];
  const track = <T extends { subscription: Subscription }>(listener: T) => {
    subscriptions.push(listener.subscription);
    return listener;
  };

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    subscriptions.forEach((s) => s.unsubscribe());
    subscriptions = [];
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it("should start the scan with the first listener and send the known devices at once", () => {
    const { scanner, manager } = setup();

    const listener = track(listen(scanner));

    expect(manager.startDeviceScan).toHaveBeenCalledTimes(1);
    expect(listener.state.emissions).toEqual([[]]);
  });

  it("should give a new listener the known devices without a new scan start", () => {
    const { scanner, manager, lastScanCallback } = setup();
    track(listen(scanner));
    lastScanCallback()(null, { id: "A" });

    const second = track(listen(scanner));

    expect(manager.startDeviceScan).toHaveBeenCalledTimes(1);
    expect(second.lastIds()).toEqual(["A"]);
  });

  it("should send the list at every tick while the scan runs, and not during a radio claim", async () => {
    const { scanner } = setup();
    const listener = track(listen(scanner));

    await vi.advanceTimersByTimeAsync(SCAN_TICK_INTERVAL * 3);
    expect(listener.state.emissions).toHaveLength(4);

    await scanner.claimRadio();
    await vi.advanceTimersByTimeAsync(SCAN_TICK_INTERVAL * 3);
    expect(listener.state.emissions).toHaveLength(4);
  });

  describe("claimRadio", () => {
    it("should stop the scan, and start it again with the known devices when it ends", async () => {
      const { scanner, manager, lastScanCallback } = setup();
      const listener = track(listen(scanner));
      lastScanCallback()(null, { id: "A" });

      const release = await scanner.claimRadio();
      expect(manager.stopDeviceScan).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(10e3);

      release();
      expect(manager.startDeviceScan).toHaveBeenCalledTimes(2);
      await vi.advanceTimersByTimeAsync(SCAN_TICK_INTERVAL);
      // The timestamp is refreshed, so that the device is not dropped as lost.
      expect(listener.state.emissions.at(-1)).toEqual([
        { device: { id: "A" }, timestamp: NOW.getTime() + 10e3 },
      ]);
      expect(listener.state.error).toBeUndefined();
    });

    it("should resolve only when the native scan is stopped, and start the next scan after it", async () => {
      const { scanner, manager } = setup();
      let endStop = () => {};
      manager.stopDeviceScan.mockReturnValueOnce(
        new Promise<void>((resolve) => {
          endStop = resolve;
        }),
      );
      track(listen(scanner));

      let release: (() => void) | undefined;
      void scanner.claimRadio().then((r) => {
        release = r;
      });
      await vi.advanceTimersByTimeAsync(0);
      expect(release).toBeUndefined();

      endStop();
      await vi.advanceTimersByTimeAsync(0);
      expect(release).toBeDefined();
      release!();
      await vi.advanceTimersByTimeAsync(0);
      expect(manager.startDeviceScan).toHaveBeenCalledTimes(2);
    });

    it("should not start a new scan before the last native stop is done", async () => {
      const { scanner, manager } = setup();
      let endStop = () => {};
      manager.stopDeviceScan.mockReturnValueOnce(
        new Promise<void>((resolve) => {
          endStop = resolve;
        }),
      );
      listen(scanner).subscription.unsubscribe();
      await vi.advanceTimersByTimeAsync(SCAN_STOP_DELAY);
      expect(manager.stopDeviceScan).toHaveBeenCalledTimes(1);

      track(listen(scanner));
      await vi.advanceTimersByTimeAsync(0);
      expect(manager.startDeviceScan).toHaveBeenCalledTimes(1);

      endStop();
      await vi.advanceTimersByTimeAsync(0);
      expect(manager.startDeviceScan).toHaveBeenCalledTimes(2);
    });

    it("should start the scan again only when all the overlapping radio claims are released", async () => {
      const { scanner, manager } = setup();
      track(listen(scanner));

      const releaseFirst = await scanner.claimRadio();
      const releaseSecond = await scanner.claimRadio();
      releaseFirst();
      releaseFirst();
      expect(manager.startDeviceScan).toHaveBeenCalledTimes(1);

      releaseSecond();
      expect(manager.startDeviceScan).toHaveBeenCalledTimes(2);
    });

    it("should start the scan when the radio claim is released, for a listener that subscribed during it", async () => {
      const { scanner, manager } = setup();
      const release = await scanner.claimRadio();

      const listener = track(listen(scanner));
      expect(manager.startDeviceScan).not.toHaveBeenCalled();
      expect(listener.state.emissions).toEqual([[]]);

      release();
      expect(manager.startDeviceScan).toHaveBeenCalledTimes(1);
    });

    it("should not start the scan when the radio claim is released if the last listener left during it", async () => {
      const { scanner, manager, lastScanCallback } = setup();
      const listener = listen(scanner);
      lastScanCallback()(null, { id: "A" });
      const release = await scanner.claimRadio();

      listener.subscription.unsubscribe();
      release();
      await vi.advanceTimersByTimeAsync(SCAN_STOP_DELAY * 2);
      expect(manager.startDeviceScan).toHaveBeenCalledTimes(1);

      // The devices are forgotten: there was no listener and no scan.
      const next = track(listen(scanner));
      expect(next.state.emissions).toEqual([[]]);
    });

    it("should ignore the results and errors of a stopped scan", async () => {
      const { scanner, lastScanCallback } = setup();
      const listener = track(listen(scanner));
      const oldScanCallback = lastScanCallback();
      const release = await scanner.claimRadio();
      release();

      oldScanCallback(null, { id: "late" });
      oldScanCallback(new Error("late error"), null);
      await vi.advanceTimersByTimeAsync(SCAN_TICK_INTERVAL);

      expect(listener.lastIds()).toEqual([]);
      expect(listener.state.error).toBeUndefined();
    });
  });

  describe("last listener", () => {
    it("should stop the scan SCAN_STOP_DELAY after the last listener unsubscribes, and forget the devices", async () => {
      const { scanner, manager, lastScanCallback } = setup();
      const listener = listen(scanner);
      lastScanCallback()(null, { id: "A" });

      listener.subscription.unsubscribe();
      await vi.advanceTimersByTimeAsync(SCAN_STOP_DELAY - 1);
      expect(manager.stopDeviceScan).not.toHaveBeenCalled();

      await vi.advanceTimersByTimeAsync(1);
      expect(manager.stopDeviceScan).toHaveBeenCalledTimes(1);
      const next = track(listen(scanner));
      expect(next.state.emissions[0]).toEqual([]);
    });

    it("should reuse the running scan for a listener that subscribes within SCAN_STOP_DELAY", async () => {
      const { scanner, manager, lastScanCallback } = setup();
      const listener = listen(scanner);
      lastScanCallback()(null, { id: "A" });

      listener.subscription.unsubscribe();
      await vi.advanceTimersByTimeAsync(SCAN_STOP_DELAY - 1);
      const next = track(listen(scanner));
      await vi.advanceTimersByTimeAsync(SCAN_STOP_DELAY * 2);

      expect(manager.stopDeviceScan).not.toHaveBeenCalled();
      expect(manager.startDeviceScan).toHaveBeenCalledTimes(1);
      expect(next.lastIds()).toEqual(["A"]);
    });

    it("should stop the scan at once for a radio claim during SCAN_STOP_DELAY", async () => {
      const { scanner, manager } = setup();
      listen(scanner).subscription.unsubscribe();

      const release = await scanner.claimRadio();
      expect(manager.stopDeviceScan).toHaveBeenCalledTimes(1);
      release();
      await vi.advanceTimersByTimeAsync(SCAN_STOP_DELAY * 2);

      expect(manager.stopDeviceScan).toHaveBeenCalledTimes(1);
      expect(manager.startDeviceScan).toHaveBeenCalledTimes(1);
    });
  });

  describe("scan errors", () => {
    it("should not send the Android scan throttle error to the listeners, and retry the start every second", async () => {
      const { scanner, manager, lastScanCallback } = setup();
      const listener = track(listen(scanner));
      lastScanCallback()(null, { id: "A" });

      lastScanCallback()(SCAN_THROTTLE_ERROR, null);

      expect(listener.state.error).toBeUndefined();
      expect(manager.stopDeviceScan).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(RETRY - 1);
      expect(manager.startDeviceScan).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(1);
      expect(manager.startDeviceScan).toHaveBeenCalledTimes(2);

      lastScanCallback()(SCAN_THROTTLE_ERROR, null);
      await vi.advanceTimersByTimeAsync(RETRY);
      expect(manager.startDeviceScan).toHaveBeenCalledTimes(3);
      expect(listener.lastIds()).toEqual(["A"]);
    });

    it("should handle the Android scan throttle error when startDeviceScan rejects", async () => {
      const { scanner, manager } = setup();
      manager.startDeviceScan.mockRejectedValueOnce(SCAN_THROTTLE_ERROR);
      const listener = track(listen(scanner));
      await vi.advanceTimersByTimeAsync(0);

      expect(listener.state.error).toBeUndefined();
      await vi.advanceTimersByTimeAsync(RETRY);
      expect(manager.startDeviceScan).toHaveBeenCalledTimes(2);
    });

    it("should not start the scan during the Android scan throttle wait, even when a radio claim is released", async () => {
      const { scanner, manager, lastScanCallback } = setup();
      track(listen(scanner));
      lastScanCallback()(SCAN_THROTTLE_ERROR, null);

      const release = await scanner.claimRadio();
      release();
      track(listen(scanner));
      expect(manager.startDeviceScan).toHaveBeenCalledTimes(1);

      await vi.advanceTimersByTimeAsync(RETRY);
      expect(manager.startDeviceScan).toHaveBeenCalledTimes(2);
    });

    it("should not start the scan after the Android scan throttle wait when no listener is left", async () => {
      const { scanner, manager, lastScanCallback } = setup();
      listen(scanner).subscription.unsubscribe();

      lastScanCallback()(SCAN_THROTTLE_ERROR, null);
      await vi.advanceTimersByTimeAsync(RETRY * 30);

      expect(manager.stopDeviceScan).toHaveBeenCalledTimes(1);
      expect(manager.startDeviceScan).toHaveBeenCalledTimes(1);
    });

    it("should send any other scan error to all the listeners, and start a new scan for the next listener", async () => {
      const { scanner, manager, lastScanCallback } = setup();
      const first = listen(scanner);
      const second = listen(scanner);
      const scanError = new Error("scan error");

      lastScanCallback()(scanError, null);

      expect(first.state.error).toBe(scanError);
      expect(second.state.error).toBe(scanError);
      expect(manager.stopDeviceScan).toHaveBeenCalledTimes(1);

      const third = track(listen(scanner));
      await vi.advanceTimersByTimeAsync(0);
      expect(manager.startDeviceScan).toHaveBeenCalledTimes(2);
      expect(third.state.emissions).toEqual([[]]);
    });

    it("should send an error to the listeners for a null device", () => {
      const { scanner, lastScanCallback } = setup();
      const listener = listen(scanner);

      lastScanCallback()(null, null);

      expect(listener.state.error).toEqual(
        new Error("Null device in startDeviceScan callback"),
      );
    });
  });
});

describe("isScanThrottleError", () => {
  it("should detect the Android scan throttle error", () => {
    expect(isScanThrottleError(SCAN_THROTTLE_ERROR)).toBe(true);
  });

  it("should not detect other errors", () => {
    expect(isScanThrottleError(new Error("scan throttle"))).toBe(false);
    expect(isScanThrottleError({ errorCode: 600, reason: "Other" })).toBe(
      false,
    );
    expect(isScanThrottleError(undefined)).toBe(false);
  });
});
