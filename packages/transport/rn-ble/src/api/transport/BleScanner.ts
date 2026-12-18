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
  timestamp: number;
};

export type BleScannerOptions = {
  manager: Pick<BleManager, "startDeviceScan" | "stopDeviceScan">;
  serviceUuids: () => string[];
  logger: LoggerPublisherService;
  updateThrottleMs: number;
};

type NativeStop = { promise: Promise<void>; isDone: boolean };

type NativeScan = { stop: () => NativeStop };

type ScanState =
  | { name: "stopped"; lastStop: NativeStop }
  | { name: "throttled"; lastStop: NativeStop }
  | {
      name: "running";
      scan: NativeScan;
      stopTimer?: ReturnType<typeof setTimeout>;
    };

/**
 * One native BLE scan shared by all the listeners. It runs when there is at
 * least 1 listener and no radio claim (a connection in progress).
 */
export class BleScanner {
  private readonly _listeners = new Set<Subscriber<ScannedDevice[]>>();
  private readonly _devicesById = new Map<string, ScannedDevice>();
  private readonly _radioClaims = new Set<symbol>();
  private _state: ScanState = {
    name: "stopped",
    lastStop: { promise: Promise.resolve(), isDone: true },
  };

  constructor(private readonly _options: BleScannerOptions) {}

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

  /** Stops the scan until the returned function is called. */
  async claimRadio(): Promise<() => void> {
    const claim = Symbol("radio claim");
    this._radioClaims.add(claim);
    this._startOrStopScan();
    if (this._state.name !== "running") await this._state.lastStop.promise;

    return () => {
      if (this._radioClaims.delete(claim)) this._startOrStopScan();
    };
  }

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
          this._stopNativeScan("stopped");
        } else {
          // A listener that comes back within the delay reuses the scan.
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
    // Else the devices seen before a radio claim are dropped as lost.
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

/** The ticks let the listeners drop a device that stopped advertising. */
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
 * Android allows 5 scan starts in 30 s. The error reason looks like:
 * "Undocumented scan throttle (code 2147483646), suggested retry date is Wed Dec 17 18:42:05 GMT+01:00 2026"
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
  // The retry date can be on the next or previous day.
  const halfDay = 12 * 3600e3;
  if (wait < -halfDay) wait += 2 * halfDay;
  if (wait > halfDay) wait -= 2 * halfDay;

  return (
    Math.min(Math.max(wait, 0), ANDROID_SCAN_THROTTLE_MAX_WAIT) +
    ANDROID_SCAN_THROTTLE_MARGIN
  );
}
