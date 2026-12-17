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

/**
 * Runs one native BLE scan for all the listeners of
 * `listenToAvailableDevices()`, with one rule: the native scan runs when there
 * is at least 1 listener, no connection in progress, and no Android scan
 * throttle wait. `_startOrStopScan()` applies this rule after every change.
 *
 * - A connection (`pause()`) stops the scan at once. The listener streams stay
 *   open and keep their device list.
 * - When the last listener unsubscribes, the scan stops SCAN_STOP_DELAY later.
 *   A listener that subscribes within this delay reuses the running scan.
 * - After an Android scan throttle error, the scan starts again at the retry
 *   date of the error. The listeners do not get this error.
 * - Any other scan error goes to all the listeners and ends their streams.
 */
export class BleScanner {
  private readonly _listeners = new Set<Subscriber<ScannedDevice[]>>();
  /**
   * Devices found by the scan. Kept during a pause, forgotten when there is no
   * listener and no scan.
   */
  private readonly _devicesById = new Map<string, ScannedDevice>();
  /** Connections in progress. They can overlap. */
  private _connections = 0;
  private _isScanning = false;
  /** Increases at each start: the callbacks of an older scan are ignored. */
  private _scanId = 0;
  /** The stopDeviceScan() call in progress. A new start waits for it. */
  private _stopping: Promise<void> | undefined;
  private _stopTimer: ReturnType<typeof setTimeout> | undefined;
  /** Set during an Android scan throttle wait. */
  private _throttleTimer: ReturnType<typeof setTimeout> | undefined;
  private _tickTimer: ReturnType<typeof setInterval> | undefined;
  private _lastUpdateAt = -Infinity;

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
   * Stops the native scan for a connection. Resolves when the native scan is
   * stopped, with the function that ends the pause. This function can be
   * called more than once.
   */
  async pause(): Promise<() => void> {
    this._connections++;
    this._startOrStopScan();
    await this._stopping;

    let isResumed = false;
    return () => {
      if (isResumed) return;
      isResumed = true;
      this._connections--;
      this._startOrStopScan();
    };
  }

  /** Applies the scan rule. Called after every change. */
  private _startOrStopScan(): void {
    const hasListeners = this._listeners.size > 0;
    const shouldScan =
      hasListeners &&
      this._connections === 0 &&
      this._throttleTimer === undefined;

    if (shouldScan) {
      this._cancelStopTimer();
      if (!this._isScanning) this._startNativeScan();
    } else if (this._isScanning) {
      if (this._connections > 0) {
        // A connection: stop at once.
        this._stopNativeScan();
      } else {
        // No listener: stop later, so that a listener that comes back reuses
        // the running scan.
        this._stopTimer ??= setTimeout(() => {
          this._stopTimer = undefined;
          this._stopNativeScan();
          this._startOrStopScan();
        }, SCAN_STOP_DELAY);
      }
    }

    if (!hasListeners && !this._isScanning) this._devicesById.clear();
  }

  private _startNativeScan(): void {
    this._logger.debug("[scan] start");
    this._isScanning = true;
    const scanId = ++this._scanId;
    const isCurrentScan = () => this._isScanning && this._scanId === scanId;

    // The devices found before a pause did not advertise during it. Without
    // this, the listeners would drop them (CONNECTION_LOST_DELAY).
    const now = Date.now();
    this._devicesById.forEach((scannedDevice) => {
      scannedDevice.timestamp = now;
    });
    this._lastUpdateAt = -Infinity;
    // Without scan result, the listeners still get the list, so that a device
    // that stopped advertising is removed (CONNECTION_LOST_DELAY).
    this._tickTimer = setInterval(
      () => this._sendThrottledUpdate(),
      SCAN_TICK_INTERVAL,
    );

    const start = async () => {
      if (!isCurrentScan()) return;
      try {
        await this._options.manager.startDeviceScan(
          this._options.serviceUuids(),
          { allowDuplicates: true },
          (error, device) => {
            if (!isCurrentScan()) return;
            if (error) this._onScanError(error);
            else if (device) this._onScanResult(device);
            else
              this._onScanError(
                new Error("Null device in startDeviceScan callback"),
              );
          },
        );
      } catch (error) {
        if (isCurrentScan()) this._onScanError(error);
      }
    };
    if (this._stopping) void this._stopping.then(start);
    else void start();
  }

  private _stopNativeScan(): void {
    this._logger.debug("[scan] stop");
    this._isScanning = false;
    this._cancelStopTimer();
    clearInterval(this._tickTimer);
    const stopping = (async () => {
      try {
        await this._options.manager.stopDeviceScan();
      } catch (error) {
        this._logger.error("[scan] Error while stopping the scan", {
          data: { error },
        });
      }
    })();
    this._stopping = stopping;
    void stopping.then(() => {
      if (this._stopping === stopping) this._stopping = undefined;
    });
  }

  private _onScanResult(device: Device): void {
    this._devicesById.set(device.id, { device, timestamp: Date.now() });
    this._sendThrottledUpdate();
  }

  private _onScanError(error: unknown): void {
    this._stopNativeScan();
    const throttleWait = getScanThrottleWait(error);
    if (throttleWait !== undefined) {
      this._logger.warn(
        `[scan] Android scan throttle: the scan starts again in ${throttleWait}ms`,
        { data: { error } },
      );
      this._throttleTimer = setTimeout(() => {
        this._throttleTimer = undefined;
        this._startOrStopScan();
      }, throttleWait);
    } else {
      this._logger.error("[scan] Scan error", { data: { error } });
      const listeners = [...this._listeners];
      this._listeners.clear();
      listeners.forEach((listener) => listener.error(error));
    }
    this._startOrStopScan();
  }

  private _sendThrottledUpdate(): void {
    const now = Date.now();
    if (now - this._lastUpdateAt < this._options.updateThrottleMs) return;
    this._lastUpdateAt = now;
    const devices = this._knownDevices();
    this._listeners.forEach((listener) => listener.next(devices));
  }

  private _cancelStopTimer(): void {
    clearTimeout(this._stopTimer);
    this._stopTimer = undefined;
  }

  private _knownDevices(): ScannedDevice[] {
    return Array.from(this._devicesById.values());
  }

  private get _logger(): LoggerPublisherService {
    return this._options.logger;
  }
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
