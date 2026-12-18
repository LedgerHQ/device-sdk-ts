import { type BleManager, type Device } from "react-native-ble-plx";
import { type LoggerPublisherService } from "@ledgerhq/device-management-kit";
import { Observable, type Subscriber } from "rxjs";

import {
  ANDROID_SCAN_THROTTLE_MARGIN,
  ANDROID_SCAN_THROTTLE_MAX_WAIT,
  SCAN_STOP_DELAY,
  SCAN_TICK_INTERVAL,
} from "@api/model/Const";

export type ScannedDevice = {
  device: Device;
  /** Time of the last advertisement received from the device. */
  timestamp: number;
};

export type BleScannerOptions = {
  manager: Pick<BleManager, "startDeviceScan" | "stopDeviceScan">;
  serviceUuids: () => string[];
  logger: LoggerPublisherService;
  /** Minimum time between two device list updates caused by the scan. */
  updateThrottleMs: number;
};

/** A stopDeviceScan() call. A new start waits until it is done. */
type NativeStop = { promise: Promise<void>; isDone: boolean };

/** A native scan in progress. */
type NativeScan = {
  /** Stops the scan. Its callbacks are ignored after this call. */
  stop: () => NativeStop;
};

/** What the native scan is doing. */
type ScanState =
  /** No native scan. */
  | { name: "stopped"; lastStop: NativeStop }
  /** No native scan until the retry date of an Android scan throttle error. */
  | { name: "throttled"; lastStop: NativeStop }
  /**
   * The native scan runs. `stopTimer` is set when no listener is left: the
   * scan stops SCAN_STOP_DELAY later.
   */
  | {
      name: "running";
      scan: NativeScan;
      stopTimer?: ReturnType<typeof setTimeout>;
    };

/**
 * Runs one native BLE scan for all the listeners of
 * `listenToAvailableDevices()`, with one rule: the native scan runs when there
 * is at least 1 listener and no radio claim.
 * `_startOrStopScan()` applies this rule after every change.
 *
 * - A radio claim (for a connection) stops the scan at once. The listener
 *   streams stay open and keep their device list.
 * - When the last listener unsubscribes, the scan stops SCAN_STOP_DELAY later.
 *   A listener that subscribes within this delay reuses the running scan.
 * - After an Android scan throttle error, the scan stays stopped until the
 *   retry date of the error. The listeners do not get this error.
 * - Any other scan error goes to all the listeners and ends their streams.
 */
export class BleScanner {
  /** The listeners of the device list. */
  private readonly _listeners = new Set<Subscriber<ScannedDevice[]>>();
  /**
   * The devices found by the scan. Kept during a radio claim, forgotten when
   * there is no listener and no scan.
   */
  private readonly _devicesById = new Map<string, ScannedDevice>();
  /**
   * The radio claims that are not released yet: 1 token for each
   * claimRadio() call. They can overlap, for example for 2 connections.
   */
  private readonly _radioClaims = new Set<symbol>();
  private _state: ScanState = {
    name: "stopped",
    lastStop: { promise: Promise.resolve(), isDone: true },
  };

  constructor(private readonly _options: BleScannerOptions) {}

  /**
   * The devices found by the scan. Subscribing adds a listener, which gets the
   * known devices at once. Unsubscribing removes it.
   */
  devices(): Observable<ScannedDevice[]> {
    return new Observable<ScannedDevice[]>((subscriber) => {
      this._listeners.add(subscriber);
      subscriber.next(this._knownDevices());
      this._startOrStopScan();
      return () => {
        this._listeners.delete(subscriber);
        this._startOrStopScan();
      };
    });
  }

  /**
   * Claims the radio, for example for a connection: the native scan stops
   * until the claim is released. Resolves when the native scan is stopped,
   * with the function that releases the claim. This function can be called
   * more than once.
   */
  async claimRadio(): Promise<() => void> {
    const claim = Symbol("radio claim");
    this._radioClaims.add(claim);
    this._startOrStopScan();
    if (this._state.name !== "running") await this._state.lastStop.promise;

    return () => {
      if (this._radioClaims.delete(claim)) this._startOrStopScan();
    };
  }

  /** Applies the scan rule. Called after every change. */
  private _startOrStopScan(): void {
    const hasListeners = this._listeners.size > 0;
    const shouldScan = hasListeners && this._radioClaims.size === 0;
    const state = this._state;

    switch (state.name) {
      case "stopped":
        if (shouldScan) this._startNativeScan(state.lastStop);
        break;
      case "throttled":
        // The end of the throttle wait applies the rule again.
        break;
      case "running":
        if (shouldScan) {
          clearTimeout(state.stopTimer);
          state.stopTimer = undefined;
        } else if (this._radioClaims.size > 0) {
          // A radio claim: stop at once.
          this._stopNativeScan("stopped");
        } else {
          // No listener: stop later, so that a listener that comes back
          // reuses the running scan.
          state.stopTimer ??= setTimeout(() => {
            this._stopNativeScan("stopped");
            this._startOrStopScan();
          }, SCAN_STOP_DELAY);
        }
        break;
    }

    if (!hasListeners && this._state.name !== "running") {
      this._devicesById.clear();
    }
  }

  private _startNativeScan(lastStop: NativeStop): void {
    this._options.logger.debug("[scan] start");
    // The devices found before a radio claim did not advertise during it.
    // Without this, the listeners would drop them (CONNECTION_LOST_DELAY).
    const now = Date.now();
    this._devicesById.forEach((scannedDevice) => {
      scannedDevice.timestamp = now;
    });

    const scan = startNativeScan({
      ...this._options,
      lastStop,
      onDevice: (device) => {
        this._devicesById.set(device.id, { device, timestamp: Date.now() });
      },
      onUpdate: () => {
        const devices = this._knownDevices();
        this._listeners.forEach((listener) => listener.next(devices));
      },
      onError: (error) => this._onScanError(error),
    });
    this._state = { name: "running", scan };
  }

  private _stopNativeScan(next: "stopped" | "throttled"): void {
    const state = this._state;
    if (state.name !== "running") return;
    this._options.logger.debug(`[scan] stop (${next})`);
    clearTimeout(state.stopTimer);
    this._state = { name: next, lastStop: state.scan.stop() };
  }

  private _onScanError(error: unknown): void {
    const throttleWait = getScanThrottleWait(error);
    if (throttleWait === undefined) {
      this._options.logger.error("[scan] Scan error", { data: { error } });
      this._stopNativeScan("stopped");
      const listeners = [...this._listeners];
      this._listeners.clear();
      listeners.forEach((listener) => listener.error(error));
    } else {
      this._options.logger.warn(
        `[scan] Android scan throttle: the scan starts again in ${throttleWait}ms`,
        { data: { error } },
      );
      this._stopNativeScan("throttled");
      setTimeout(() => {
        if (this._state.name !== "throttled") return;
        this._state = { name: "stopped", lastStop: this._state.lastStop };
        this._startOrStopScan();
      }, throttleWait);
    }
    this._startOrStopScan();
  }

  private _knownDevices(): ScannedDevice[] {
    return Array.from(this._devicesById.values());
  }
}

/**
 * Starts the native scan when `lastStop` is done. Calls `onDevice` for each
 * scan result, and `onUpdate` after a result and every SCAN_TICK_INTERVAL, at
 * most once every `updateThrottleMs`. The ticks let the listeners drop a device
 * that stopped advertising (CONNECTION_LOST_DELAY).
 */
function startNativeScan(params: {
  manager: BleScannerOptions["manager"];
  serviceUuids: () => string[];
  logger: LoggerPublisherService;
  updateThrottleMs: number;
  lastStop: NativeStop;
  onDevice: (device: Device) => void;
  onUpdate: () => void;
  onError: (error: unknown) => void;
}): NativeScan {
  let isStopped = false;
  let lastUpdateAt = -Infinity;
  const update = () => {
    const now = Date.now();
    if (now - lastUpdateAt < params.updateThrottleMs) return;
    lastUpdateAt = now;
    params.onUpdate();
  };
  const tick = setInterval(update, SCAN_TICK_INTERVAL);

  const start = async () => {
    if (isStopped) return;
    try {
      await params.manager.startDeviceScan(
        params.serviceUuids(),
        { allowDuplicates: true },
        (error, device) => {
          if (isStopped) return;
          if (error) {
            params.onError(error);
          } else if (device) {
            params.onDevice(device);
            update();
          } else {
            params.onError(
              new Error("Null device in startDeviceScan callback"),
            );
          }
        },
      );
    } catch (error) {
      if (!isStopped) params.onError(error);
    }
  };
  if (params.lastStop.isDone) void start();
  else void params.lastStop.promise.then(start);

  return {
    stop: () => {
      isStopped = true;
      clearInterval(tick);
      const stop: NativeStop = {
        promise: (async () => {
          try {
            await params.manager.stopDeviceScan();
          } catch (error) {
            params.logger.error("[scan] Error while stopping the scan", {
              data: { error },
            });
          }
        })(),
        isDone: false,
      };
      void stop.promise.then(() => {
        stop.isDone = true;
      });
      return stop;
    },
  };
}

/**
 * Android allows an app to start 5 scans in 30 seconds. RxAndroidBle (used by
 * react-native-ble-plx) refuses the next start with an error whose reason
 * gives the time when a start is allowed again, in the local time of the
 * phone, for example:
 * "Undocumented scan throttle (code 2147483646), suggested retry date is Wed Dec 17 18:42:05 GMT+01:00 2026"
 *
 * @returns The time to wait before the next start, or undefined if the error
 * is not a scan throttle error.
 */
export function getScanThrottleWait(
  error: unknown,
  now: Date = new Date(),
): number | undefined {
  const reason =
    typeof error === "object" && error !== null && "reason" in error
      ? error.reason
      : undefined;
  if (typeof reason !== "string" || !/scan throttle/i.test(reason)) {
    return undefined;
  }

  const time = /retry date is .*?(\d{1,2}):(\d{2}):(\d{2})/.exec(reason);
  if (!time) return ANDROID_SCAN_THROTTLE_MAX_WAIT;

  const retryDate = new Date(now);
  retryDate.setHours(Number(time[1]), Number(time[2]), Number(time[3]), 0);
  let wait = retryDate.getTime() - now.getTime();
  // The retry date can be on the next day (or the previous day) of `now`.
  const halfDay = 12 * 3600e3;
  if (wait < -halfDay) wait += 2 * halfDay;
  if (wait > halfDay) wait -= 2 * halfDay;

  return (
    Math.min(Math.max(wait, 0), ANDROID_SCAN_THROTTLE_MAX_WAIT) +
    ANDROID_SCAN_THROTTLE_MARGIN
  );
}
