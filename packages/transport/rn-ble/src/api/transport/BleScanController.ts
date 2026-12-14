import { type BleManager, type Device } from "react-native-ble-plx";
import { type LoggerPublisherService } from "@ledgerhq/device-management-kit";
import { Observable } from "rxjs";
import { type Actor, createActor } from "xstate";

import { createBleScanMachine } from "@api/transport/BleScanMachine";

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

type Listener = {
  next: (devices: ScannedDevice[]) => void;
  error: (error: unknown) => void;
};

/**
 * Controls the native BLE scan for all the listeners of
 * `listenToAvailableDevices()`.
 *
 * The scan lifecycle (when to start, pause and stop the native scan) is the
 * state machine in BleScanMachine. This class connects it to the listeners:
 * it sends the machine events, keeps the devices found by the scan, and sends
 * the device list to the listeners.
 */
export class BleScanController {
  private readonly _listeners = new Set<Listener>();
  /**
   * Devices found by the scan. Kept during a pause, forgotten when the scan
   * stops with no listener.
   */
  private readonly _devicesById = new Map<string, ScannedDevice>();
  /** Time of the last update caused by the scan, for the update throttle. */
  private _lastUpdateAt = -Infinity;
  /** The last stopDeviceScan call. */
  private _nativeStop: Promise<void> = Promise.resolve();
  private readonly _actor: Actor<ReturnType<typeof createBleScanMachine>>;

  constructor(private readonly _options: BleScanControllerOptions) {
    const machine = createBleScanMachine({
      startNativeScan: (onDevice, onError) =>
        this._startNativeScan(onDevice, onError),
      stopNativeScan: () => void this._stopNativeScan(),
      onScanStarted: () => this._onScanStarted(),
      onScanResult: (device) => this._onScanResult(device),
      onTick: () => this._sendThrottledUpdate(),
      onScanError: (error) => this._onScanError(error),
      forgetDevices: () => this._devicesById.clear(),
    });
    this._actor = createActor(machine, {
      input: { limitScanStarts: _options.limitScanStarts },
    });
    let lastState = "";
    this._actor.subscribe((snapshot) => {
      const state = JSON.stringify(snapshot.value);
      if (state !== lastState) {
        this._options.logger.debug(`[scan] ${lastState} -> ${state}`);
        lastState = state;
      }
    });
    this._actor.start();
  }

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
   * Pauses the native scan for a connection. Resolves when the native scan is
   * stopped, with a function that ends the pause. The function can be called
   * more than once.
   */
  async pause(): Promise<() => void> {
    this._actor.send({ type: "PAUSE" });
    await this._nativeStop;

    let isResumed = false;
    return () => {
      if (isResumed) return;
      isResumed = true;
      this._actor.send({ type: "RESUME" });
    };
  }

  /**
   * Stops the native scan now and forgets the devices, for
   * `stopDiscovering()`. Call it after the listeners are removed, or the next
   * event starts the scan again.
   */
  async stop(): Promise<void> {
    const wasRunning = this._actor.getSnapshot().matches("running");
    this._actor.send({ type: "STOP" });
    this._devicesById.clear();
    // Stops a native scan that the machine does not know about.
    if (!wasRunning) void this._stopNativeScan();
    await this._nativeStop;
  }

  private _addListener(listener: Listener): void {
    this._listeners.add(listener);
    const wasRunning = this._actor.getSnapshot().matches("running");
    this._actor.send({ type: "LISTENER_ADDED" });
    // A scan start sends the known devices to every listener. Without a
    // start, the new listener gets them here.
    const hasStarted =
      !wasRunning && this._actor.getSnapshot().matches("running");
    if (!hasStarted) listener.next(this._knownDevices());
  }

  private _removeListener(listener: Listener): void {
    if (this._listeners.delete(listener)) {
      this._actor.send({ type: "LISTENER_REMOVED" });
    }
  }

  private _startNativeScan(
    onDevice: (device: Device) => void,
    onError: (error: unknown) => void,
  ): void {
    void (async () => {
      try {
        await this._options.manager.startDeviceScan(
          this._options.serviceUuids(),
          { allowDuplicates: true },
          (error, device) => {
            if (error) onError(error);
            else if (device) onDevice(device);
            else onError(new Error("Null device in startDeviceScan callback"));
          },
        );
      } catch (error) {
        onError(error);
      }
    })();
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

  private _onScanStarted(): void {
    const now = Date.now();
    this._lastUpdateAt = -Infinity;
    // A stopped scan receives no advertisement. Without this, the listeners
    // would remove every device found before the stop (CONNECTION_LOST_DELAY).
    this._devicesById.forEach((scannedDevice) => {
      scannedDevice.timestamp = now;
    });
    // Every listener gets the known devices at once, without waiting for a
    // scan result. This is outside the update throttle, so it does not delay
    // the first scan result.
    this._sendUpdate();
  }

  private _onScanResult(device: Device): void {
    this._devicesById.set(device.id, { device, timestamp: Date.now() });
    this._sendThrottledUpdate();
  }

  private _onScanError(error: unknown): void {
    this._options.logger.error("[scan] Scan error", { data: { error } });
    const listeners = [...this._listeners];
    this._listeners.clear();
    listeners.forEach((listener) => listener.error(error));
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
}
