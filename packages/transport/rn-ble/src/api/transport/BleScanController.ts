import { type BleManager, type Device } from "react-native-ble-plx";
import { type LoggerPublisherService } from "@ledgerhq/device-management-kit";
import { Observable } from "rxjs";

import {
  ANDROID_SCAN_START_LIMIT,
  ANDROID_SCAN_START_MARGIN,
  ANDROID_SCAN_START_WINDOW,
  SCAN_STOP_DELAY,
} from "@api/model/Const";

export type ScannedDevice = {
  device: Device;
  /** Time of the last advertisement received from the device. */
  timestamp: number;
};

export type BleScanControllerOptions = {
  manager: Pick<BleManager, "startDeviceScan" | "stopDeviceScan">;
  serviceUuids: () => string[];
  logger: LoggerPublisherService;
  /** True on Android: limit the scan starts to ANDROID_SCAN_START_LIMIT in ANDROID_SCAN_START_WINDOW. */
  limitScanStarts: boolean;
  /** Minimum time between two device list updates caused by the scan. */
  updateThrottleMs: number;
};

/** The device list is sent again at this interval when the scan reports nothing. */
const IDLE_UPDATE_INTERVAL = 1000;

type Listener = {
  next: (devices: ScannedDevice[]) => void;
  error: (error: unknown) => void;
};

type Timer = ReturnType<typeof setTimeout>;

type RunningScan = {
  /** Identifies the native scan, to ignore the results of a scan that is stopped. */
  id: number;
  /** Sends the device list every IDLE_UPDATE_INTERVAL. */
  ticker: ReturnType<typeof setInterval>;
};

type Phase =
  /** The native scan does not run. */
  | { name: "stopped" }
  /** A scan is necessary, but Android does not allow a new scan start yet. */
  | { name: "waitingToStart"; timer: Timer }
  /** The native scan runs. */
  | { name: "scanning"; scan: RunningScan }
  /**
   * The last listener left. The native scan continues until the timer ends,
   * so that a listener that comes back reuses it.
   */
  | { name: "stoppingSoon"; scan: RunningScan; timer: Timer };

/**
 * Controls the native BLE scan for all the listeners of
 * `listenToAvailableDevices()`.
 *
 * The native scan is necessary when there is at least one listener and no
 * connection in progress (see `pause()`). Each event changes `_listeners` or
 * `_pauseCount`, then `_update()` moves to the phase that matches them:
 *
 * - stopped → scanning: the first listener subscribes, or the last pause ends.
 *   If Android does not allow a new scan start yet: stopped → waitingToStart.
 * - scanning → stoppingSoon: the last listener unsubscribes. The scan stops
 *   after SCAN_STOP_DELAY, unless a listener subscribes again.
 * - scanning → stopped: a connection starts (pause).
 *
 * An Android scan throttle error does not go to the listeners: the scan
 * starts again after ANDROID_SCAN_START_WINDOW. Any other scan error goes to all the
 * listeners and removes them.
 */
export class BleScanController {
  private readonly _listeners = new Set<Listener>();
  /** Number of connections in progress. The native scan does not run while it is greater than 0. */
  private _pauseCount = 0;
  private _phase: Phase = { name: "stopped" };
  private _lastScanId = 0;
  /**
   * Devices found by the scan. Kept during a pause, forgotten when the scan
   * stops with no listener.
   */
  private readonly _devicesById = new Map<string, ScannedDevice>();
  /** Time of the last update caused by the scan, for the update throttle. */
  private _lastUpdateAt = -Infinity;
  /** Start times of the recent native scans, for the Android limit. */
  private _startTimes: number[] = [];
  /** After an Android scan throttle error, no scan can start before this time. */
  private _throttledUntil = 0;
  /** The last stopDeviceScan call. */
  private _nativeStop: Promise<void> = Promise.resolve();

  constructor(private readonly _options: BleScanControllerOptions) {}

  /**
   * The devices found by the scan. Subscribing adds a listener, and
   * unsubscribing removes it. A new listener gets the known devices at once.
   */
  devices(): Observable<ScannedDevice[]> {
    return new Observable<ScannedDevice[]>((subscriber) => {
      const listener: Listener = {
        next: (devices) => subscriber.next(devices),
        error: (error) => subscriber.error(error),
      };
      this._addListener(listener);
      return () => this._removeListener(listener);
    });
  }

  /**
   * Pauses the native scan for a connection: on Android, a scan during a
   * connection is a known cause of failed connections. Resolves when the
   * native scan is stopped, with a function that ends the pause. The function
   * can be called more than once.
   */
  async pause(): Promise<() => void> {
    this._pauseCount++;
    this._update();
    await this._nativeStop;

    let isResumed = false;
    return () => {
      if (isResumed) return;
      isResumed = true;
      this._pauseCount--;
      this._update();
    };
  }

  /**
   * Stops the native scan now and forgets the devices, for
   * `stopDiscovering()`. Call it after the listeners are removed, or the next
   * event starts the scan again.
   */
  async stop(): Promise<void> {
    this._clearTimers(this._phase);
    this._setPhase({ name: "stopped" });
    this._devicesById.clear();
    await this._stopNativeScan();
  }

  private _addListener(listener: Listener): void {
    this._listeners.add(listener);
    const wasStopped = this._phase.name === "stopped";
    this._update();
    // A scan start sends the known devices to every listener. Without a
    // start, the new listener gets them here.
    const hasStarted = wasStopped && this._phase.name === "scanning";
    if (!hasStarted) listener.next(this._knownDevices());
  }

  private _removeListener(listener: Listener): void {
    if (this._listeners.delete(listener)) this._update();
  }

  /** Moves to the phase that matches the listeners and the pauses. */
  private _update(): void {
    const hasListeners = this._listeners.size > 0;
    const isPaused = this._pauseCount > 0;
    const phase = this._phase;

    switch (phase.name) {
      case "stopped":
        if (hasListeners && !isPaused) this._startWhenAllowed();
        break;
      case "waitingToStart":
        if (!hasListeners || isPaused) {
          clearTimeout(phase.timer);
          this._setPhase({ name: "stopped" });
        }
        break;
      case "scanning":
        if (isPaused) {
          this._stopScan();
        } else if (!hasListeners) {
          this._setPhase({
            name: "stoppingSoon",
            scan: phase.scan,
            timer: setTimeout(() => this._stopScan(), SCAN_STOP_DELAY),
          });
        }
        break;
      case "stoppingSoon":
        if (isPaused) {
          this._stopScan();
        } else if (hasListeners) {
          clearTimeout(phase.timer);
          this._setPhase({ name: "scanning", scan: phase.scan });
        }
        break;
    }
  }

  /** Starts the native scan now, or when Android allows a new scan start. */
  private _startWhenAllowed(): void {
    const delay = this._nextAllowedStartAt() - Date.now();
    if (delay <= 0) {
      this._startScan();
      return;
    }
    this._options.logger.info(
      `[scan] Too many scan starts for Android, next start in ${delay}ms`,
    );
    this._setPhase({
      name: "waitingToStart",
      timer: setTimeout(() => {
        this._setPhase({ name: "stopped" });
        this._update();
      }, delay),
    });
  }

  /** Earliest time when Android allows a new scan start. */
  private _nextAllowedStartAt(): number {
    const now = Date.now();
    this._startTimes = this._startTimes.filter(
      (startTime) => now - startTime < ANDROID_SCAN_START_WINDOW,
    );
    const oldestCountedStart = this._startTimes.at(-ANDROID_SCAN_START_LIMIT);
    const limitEndsAt =
      this._options.limitScanStarts && oldestCountedStart !== undefined
        ? oldestCountedStart +
          ANDROID_SCAN_START_WINDOW +
          ANDROID_SCAN_START_MARGIN
        : 0;
    return Math.max(limitEndsAt, this._throttledUntil);
  }

  private _startScan(): void {
    const scan: RunningScan = {
      id: ++this._lastScanId,
      ticker: setInterval(
        () => this._sendThrottledUpdate(),
        IDLE_UPDATE_INTERVAL,
      ),
    };
    const now = Date.now();
    this._startTimes.push(now);
    this._lastUpdateAt = -Infinity;
    // A stopped scan receives no advertisement. Without this, the listeners
    // would remove every device found before the stop (CONNECTION_LOST_DELAY).
    this._devicesById.forEach((scannedDevice) => {
      scannedDevice.timestamp = now;
    });
    this._setPhase({ name: "scanning", scan });

    // Every listener gets the known devices at once, without waiting for a
    // scan result. This is outside the update throttle, so it does not delay
    // the first scan result.
    this._sendUpdate();

    void (async () => {
      try {
        await this._options.manager.startDeviceScan(
          this._options.serviceUuids(),
          { allowDuplicates: true },
          (error, device) => this._onScanResult(scan.id, error, device),
        );
      } catch (error) {
        this._onScanError(scan.id, error);
      }
    })();
  }

  /** Stops the running native scan. */
  private _stopScan(): void {
    this._clearTimers(this._phase);
    this._setPhase({ name: "stopped" });
    if (this._listeners.size === 0) this._devicesById.clear();
    void this._stopNativeScan();
  }

  private _onScanResult(
    scanId: number,
    error: unknown,
    device: Device | null,
  ): void {
    if (!this._isRunning(scanId)) return;
    if (error) {
      this._onScanError(scanId, error);
      return;
    }
    if (!device) {
      this._onScanError(
        scanId,
        new Error("Null device in startDeviceScan callback"),
      );
      return;
    }
    this._devicesById.set(device.id, { device, timestamp: Date.now() });
    this._sendThrottledUpdate();
  }

  private _onScanError(scanId: number, error: unknown): void {
    if (!this._isRunning(scanId)) return;

    if (isScanThrottleError(error)) {
      this._options.logger.warn(
        `[scan] Android scan throttle, next start in ${ANDROID_SCAN_START_WINDOW}ms`,
        { data: { error } },
      );
      this._throttledUntil = Date.now() + ANDROID_SCAN_START_WINDOW;
      this._stopScan();
      this._update();
      return;
    }

    this._options.logger.error("[scan] Scan error", { data: { error } });
    const listeners = [...this._listeners];
    this._listeners.clear();
    this._stopScan();
    listeners.forEach((listener) => listener.error(error));
  }

  /** True if the native scan with this id is still running. */
  private _isRunning(scanId: number): boolean {
    const phase = this._phase;
    return (
      (phase.name === "scanning" || phase.name === "stoppingSoon") &&
      phase.scan.id === scanId
    );
  }

  private _sendThrottledUpdate(): void {
    const now = Date.now();
    if (now - this._lastUpdateAt < this._options.updateThrottleMs) return;
    this._lastUpdateAt = now;
    this._sendUpdate();
  }

  private _sendUpdate(): void {
    const devices = this._knownDevices();
    [...this._listeners].forEach((listener) => listener.next(devices));
  }

  private _knownDevices(): ScannedDevice[] {
    return Array.from(this._devicesById.values());
  }

  private _clearTimers(phase: Phase): void {
    if (phase.name === "scanning" || phase.name === "stoppingSoon") {
      clearInterval(phase.scan.ticker);
    }
    if (phase.name === "waitingToStart" || phase.name === "stoppingSoon") {
      clearTimeout(phase.timer);
    }
  }

  private _setPhase(phase: Phase): void {
    if (phase.name !== this._phase.name) {
      this._options.logger.debug(`[scan] ${this._phase.name} -> ${phase.name}`);
    }
    this._phase = phase;
  }

  private _stopNativeScan(): Promise<void> {
    this._nativeStop = (async () => {
      try {
        await this._options.manager.stopDeviceScan();
      } catch (error) {
        this._options.logger.error("[scan] Error while stopping the scan", {
          data: { error },
        });
      }
    })();
    return this._nativeStop;
  }
}

/**
 * True for the error that react-native-ble-plx sends when Android refuses a
 * scan start because the app started too many scans (ScanStartFailed,
 * "Undocumented scan throttle").
 */
function isScanThrottleError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "reason" in error &&
    typeof error.reason === "string" &&
    /scan throttle/i.test(error.reason)
  );
}
