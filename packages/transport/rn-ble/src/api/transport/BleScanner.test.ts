import { type Device } from "react-native-ble-plx";
import { type LoggerPublisherService } from "@ledgerhq/device-management-kit";
import { type Subscription } from "rxjs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  ANDROID_SCAN_THROTTLE_RETRY_INTERVAL_MS,
  CONNECTION_LOST_DELAY,
  SCAN_STOP_DELAY_MS,
  SCAN_TICK_INTERVAL_MS,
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
const RETRY = ANDROID_SCAN_THROTTLE_RETRY_INTERVAL_MS;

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
    // GIVEN
    const { scanner, manager } = setup();

    // WHEN
    const listener = track(listen(scanner));

    // THEN
    expect(manager.startDeviceScan).toHaveBeenCalledTimes(1);
    expect(listener.state.emissions).toEqual([[]]);
  });

  it("should give a new listener the known devices without a new scan start", () => {
    // GIVEN
    const { scanner, manager, lastScanCallback } = setup();
    track(listen(scanner));
    lastScanCallback()(null, { id: "A" });

    // WHEN
    const second = track(listen(scanner));

    // THEN
    expect(manager.startDeviceScan).toHaveBeenCalledTimes(1);
    expect(second.lastIds()).toEqual(["A"]);
  });

  it("should send the list at every tick while the scan runs", async () => {
    // GIVEN
    const { scanner } = setup();
    const listener = track(listen(scanner));

    // WHEN
    await vi.advanceTimersByTimeAsync(SCAN_TICK_INTERVAL_MS * 3);

    // THEN
    expect(listener.state.emissions).toHaveLength(4);
  });

  it("should not send the list during a radio claim", async () => {
    // GIVEN
    const { scanner } = setup();
    const listener = track(listen(scanner));
    await scanner.claimRadio();

    // WHEN
    await vi.advanceTimersByTimeAsync(SCAN_TICK_INTERVAL_MS * 3);

    // THEN
    expect(listener.state.emissions).toHaveLength(1);
  });

  describe("claimRadio", () => {
    it("should stop the scan", async () => {
      // GIVEN
      const { scanner, manager } = setup();
      track(listen(scanner));

      // WHEN
      await scanner.claimRadio();

      // THEN
      expect(manager.stopDeviceScan).toHaveBeenCalledTimes(1);
    });

    it("should start the scan again with the known devices when the claim is released", async () => {
      // GIVEN
      const { scanner, manager, lastScanCallback } = setup();
      const listener = track(listen(scanner));
      lastScanCallback()(null, { id: "A" });
      const release = await scanner.claimRadio();
      await vi.advanceTimersByTimeAsync(10e3);

      // WHEN
      release();
      await vi.advanceTimersByTimeAsync(SCAN_TICK_INTERVAL_MS);

      // THEN the timestamp is refreshed, so the device is not dropped as lost
      expect(manager.startDeviceScan).toHaveBeenCalledTimes(2);
      expect(listener.state.emissions.at(-1)).toEqual([
        { device: { id: "A" }, timestamp: NOW.getTime() + 10e3 },
      ]);
      expect(listener.state.error).toBeUndefined();
    });

    it("should not list again a device that was lost before the claim", async () => {
      // GIVEN
      const { scanner, lastScanCallback } = setup();
      const listener = track(listen(scanner));
      lastScanCallback()(null, { id: "lost" });
      await vi.advanceTimersByTimeAsync(CONNECTION_LOST_DELAY);
      lastScanCallback()(null, { id: "present" });

      // WHEN
      const release = await scanner.claimRadio();
      release();
      await vi.advanceTimersByTimeAsync(SCAN_TICK_INTERVAL_MS);

      // THEN
      expect(listener.lastIds()).toEqual(["present"]);
    });

    it("should resolve only when the native scan is stopped", async () => {
      // GIVEN
      const { scanner, manager } = setup();
      let endStop = () => {};
      manager.stopDeviceScan.mockReturnValueOnce(
        new Promise<void>((resolve) => {
          endStop = resolve;
        }),
      );
      track(listen(scanner));

      // WHEN
      let release: (() => void) | undefined;
      void scanner.claimRadio().then((r) => {
        release = r;
      });
      await vi.advanceTimersByTimeAsync(0);

      // THEN
      expect(release).toBeUndefined();

      // WHEN
      endStop();
      await vi.advanceTimersByTimeAsync(0);

      // THEN
      expect(release).toBeDefined();
    });

    it("should not start a new scan before the last native stop is done", async () => {
      // GIVEN
      const { scanner, manager } = setup();
      let endStop = () => {};
      manager.stopDeviceScan.mockReturnValueOnce(
        new Promise<void>((resolve) => {
          endStop = resolve;
        }),
      );
      listen(scanner).subscription.unsubscribe();
      await vi.advanceTimersByTimeAsync(SCAN_STOP_DELAY_MS);
      expect(manager.stopDeviceScan).toHaveBeenCalledTimes(1);

      // WHEN
      track(listen(scanner));
      await vi.advanceTimersByTimeAsync(0);

      // THEN
      expect(manager.startDeviceScan).toHaveBeenCalledTimes(1);

      // WHEN
      endStop();
      await vi.advanceTimersByTimeAsync(0);

      // THEN
      expect(manager.startDeviceScan).toHaveBeenCalledTimes(2);
    });

    it("should start the scan again only when all the overlapping radio claims are released", async () => {
      // GIVEN
      const { scanner, manager } = setup();
      track(listen(scanner));
      const releaseFirst = await scanner.claimRadio();
      const releaseSecond = await scanner.claimRadio();

      // WHEN
      releaseFirst();
      releaseFirst();

      // THEN
      expect(manager.startDeviceScan).toHaveBeenCalledTimes(1);

      // WHEN
      releaseSecond();

      // THEN
      expect(manager.startDeviceScan).toHaveBeenCalledTimes(2);
    });

    it("should start the scan when the radio claim is released, for a listener that subscribed during it", async () => {
      // GIVEN
      const { scanner, manager } = setup();
      const release = await scanner.claimRadio();

      // WHEN
      const listener = track(listen(scanner));

      // THEN
      expect(manager.startDeviceScan).not.toHaveBeenCalled();
      expect(listener.state.emissions).toEqual([[]]);

      // WHEN
      release();

      // THEN
      expect(manager.startDeviceScan).toHaveBeenCalledTimes(1);
    });

    it("should not start the scan when the radio claim is released if the last listener left during it", async () => {
      // GIVEN
      const { scanner, manager, lastScanCallback } = setup();
      const listener = listen(scanner);
      lastScanCallback()(null, { id: "A" });
      const release = await scanner.claimRadio();

      // WHEN
      listener.subscription.unsubscribe();
      release();
      await vi.advanceTimersByTimeAsync(SCAN_STOP_DELAY_MS * 2);

      // THEN the scan stays stopped and the devices are forgotten
      expect(manager.startDeviceScan).toHaveBeenCalledTimes(1);
      const next = track(listen(scanner));
      expect(next.state.emissions).toEqual([[]]);
    });

    it("should ignore the results and errors of a stopped scan", async () => {
      // GIVEN
      const { scanner, lastScanCallback } = setup();
      const listener = track(listen(scanner));
      const oldScanCallback = lastScanCallback();
      const release = await scanner.claimRadio();
      release();

      // WHEN
      oldScanCallback(null, { id: "late" });
      oldScanCallback(new Error("late error"), null);
      await vi.advanceTimersByTimeAsync(SCAN_TICK_INTERVAL_MS);

      // THEN
      expect(listener.lastIds()).toEqual([]);
      expect(listener.state.error).toBeUndefined();
    });
  });

  describe("last listener", () => {
    it("should stop the scan SCAN_STOP_DELAY_MS after the last listener unsubscribes, and forget the devices", async () => {
      // GIVEN
      const { scanner, manager, lastScanCallback } = setup();
      const listener = listen(scanner);
      lastScanCallback()(null, { id: "A" });

      // WHEN
      listener.subscription.unsubscribe();
      await vi.advanceTimersByTimeAsync(SCAN_STOP_DELAY_MS - 1);

      // THEN
      expect(manager.stopDeviceScan).not.toHaveBeenCalled();

      // WHEN
      await vi.advanceTimersByTimeAsync(1);

      // THEN
      expect(manager.stopDeviceScan).toHaveBeenCalledTimes(1);
      const next = track(listen(scanner));
      expect(next.state.emissions[0]).toEqual([]);
    });

    it("should reuse the running scan for a listener that subscribes within SCAN_STOP_DELAY_MS", async () => {
      // GIVEN
      const { scanner, manager, lastScanCallback } = setup();
      const listener = listen(scanner);
      lastScanCallback()(null, { id: "A" });

      // WHEN
      listener.subscription.unsubscribe();
      await vi.advanceTimersByTimeAsync(SCAN_STOP_DELAY_MS - 1);
      const next = track(listen(scanner));
      await vi.advanceTimersByTimeAsync(SCAN_STOP_DELAY_MS * 2);

      // THEN
      expect(manager.stopDeviceScan).not.toHaveBeenCalled();
      expect(manager.startDeviceScan).toHaveBeenCalledTimes(1);
      expect(next.lastIds()).toEqual(["A"]);
    });

    it("should stop the scan at once for a radio claim during SCAN_STOP_DELAY_MS", async () => {
      // GIVEN
      const { scanner, manager } = setup();
      listen(scanner).subscription.unsubscribe();

      // WHEN
      const release = await scanner.claimRadio();

      // THEN
      expect(manager.stopDeviceScan).toHaveBeenCalledTimes(1);

      // WHEN
      release();
      await vi.advanceTimersByTimeAsync(SCAN_STOP_DELAY_MS * 2);

      // THEN
      expect(manager.stopDeviceScan).toHaveBeenCalledTimes(1);
      expect(manager.startDeviceScan).toHaveBeenCalledTimes(1);
    });
  });

  describe("scan errors", () => {
    it("should not send the Android scan throttle error to the listeners, and retry the start every second", async () => {
      // GIVEN
      const { scanner, manager, lastScanCallback } = setup();
      const listener = track(listen(scanner));
      lastScanCallback()(null, { id: "A" });

      // WHEN
      lastScanCallback()(SCAN_THROTTLE_ERROR, null);
      await vi.advanceTimersByTimeAsync(RETRY - 1);

      // THEN
      expect(listener.state.error).toBeUndefined();
      expect(manager.stopDeviceScan).toHaveBeenCalledTimes(1);
      expect(manager.startDeviceScan).toHaveBeenCalledTimes(1);

      // WHEN
      await vi.advanceTimersByTimeAsync(1);

      // THEN
      expect(manager.startDeviceScan).toHaveBeenCalledTimes(2);

      // WHEN the retry is refused too
      lastScanCallback()(SCAN_THROTTLE_ERROR, null);
      await vi.advanceTimersByTimeAsync(RETRY);

      // THEN
      expect(manager.startDeviceScan).toHaveBeenCalledTimes(3);
      expect(listener.lastIds()).toEqual(["A"]);
    });

    it("should handle the Android scan throttle error when startDeviceScan rejects", async () => {
      // GIVEN
      const { scanner, manager } = setup();
      manager.startDeviceScan.mockRejectedValueOnce(SCAN_THROTTLE_ERROR);

      // WHEN
      const listener = track(listen(scanner));
      await vi.advanceTimersByTimeAsync(RETRY);

      // THEN
      expect(listener.state.error).toBeUndefined();
      expect(manager.startDeviceScan).toHaveBeenCalledTimes(2);
    });

    it("should not start the scan during the Android scan throttle wait, even when a radio claim is released", async () => {
      // GIVEN
      const { scanner, manager, lastScanCallback } = setup();
      track(listen(scanner));
      lastScanCallback()(SCAN_THROTTLE_ERROR, null);

      // WHEN
      const release = await scanner.claimRadio();
      release();
      track(listen(scanner));

      // THEN
      expect(manager.startDeviceScan).toHaveBeenCalledTimes(1);

      // WHEN
      await vi.advanceTimersByTimeAsync(RETRY);

      // THEN
      expect(manager.startDeviceScan).toHaveBeenCalledTimes(2);
    });

    it("should not start the scan after the Android scan throttle wait when no listener is left", async () => {
      // GIVEN
      const { scanner, manager, lastScanCallback } = setup();
      listen(scanner).subscription.unsubscribe();

      // WHEN
      lastScanCallback()(SCAN_THROTTLE_ERROR, null);
      await vi.advanceTimersByTimeAsync(RETRY * 30);

      // THEN
      expect(manager.stopDeviceScan).toHaveBeenCalledTimes(1);
      expect(manager.startDeviceScan).toHaveBeenCalledTimes(1);
    });

    it("should send any other scan error to all the listeners", () => {
      // GIVEN
      const { scanner, manager, lastScanCallback } = setup();
      const first = listen(scanner);
      const second = listen(scanner);
      const scanError = new Error("scan error");

      // WHEN
      lastScanCallback()(scanError, null);

      // THEN
      expect(first.state.error).toBe(scanError);
      expect(second.state.error).toBe(scanError);
      expect(manager.stopDeviceScan).toHaveBeenCalledTimes(1);
    });

    it("should start a new scan for the next listener after any other scan error", async () => {
      // GIVEN
      const { scanner, manager, lastScanCallback } = setup();
      listen(scanner);
      lastScanCallback()(new Error("scan error"), null);

      // WHEN
      const next = track(listen(scanner));
      await vi.advanceTimersByTimeAsync(0);

      // THEN
      expect(manager.startDeviceScan).toHaveBeenCalledTimes(2);
      expect(next.state.emissions).toEqual([[]]);
    });

    it("should send an error to the listeners for a null device", () => {
      // GIVEN
      const { scanner, lastScanCallback } = setup();
      const listener = listen(scanner);

      // WHEN
      lastScanCallback()(null, null);

      // THEN
      expect(listener.state.error).toEqual(
        new Error("Null device in startDeviceScan callback"),
      );
    });
  });
});

describe("isScanThrottleError", () => {
  it("should detect the Android scan throttle error", () => {
    // WHEN
    const result = isScanThrottleError(SCAN_THROTTLE_ERROR);

    // THEN
    expect(result).toBe(true);
  });

  it.each([
    ["an Error", new Error("scan throttle")],
    ["another ScanStartFailed reason", { errorCode: 600, reason: "Other" }],
    ["undefined", undefined],
  ])("should not detect %s", (_, error) => {
    // WHEN
    const result = isScanThrottleError(error);

    // THEN
    expect(result).toBe(false);
  });
});
