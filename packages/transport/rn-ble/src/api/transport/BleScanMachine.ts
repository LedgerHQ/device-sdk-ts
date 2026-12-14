import { type Device } from "react-native-ble-plx";
import { and, assign, fromCallback, setup } from "xstate";

import {
  ANDROID_SCAN_START_LIMIT,
  ANDROID_SCAN_START_MARGIN,
  ANDROID_SCAN_START_WINDOW,
  SCAN_STOP_DELAY,
} from "@api/model/Const";

/** The device list is sent again at this interval when the scan reports nothing. */
const IDLE_UPDATE_INTERVAL = 1000;

export type BleScanEvent =
  | { type: "LISTENER_ADDED" }
  | { type: "LISTENER_REMOVED" }
  /** A connection starts: on Android, a scan during a connection is a known cause of failed connections. */
  | { type: "PAUSE" }
  | { type: "RESUME" }
  /** stopDiscovering() */
  | { type: "STOP" }
  | { type: "SCAN_RESULT"; device: Device }
  | { type: "SCAN_ERROR"; error: unknown }
  /** Sent every IDLE_UPDATE_INTERVAL while the native scan runs. */
  | { type: "TICK" };

type BleScanContext = {
  /** Number of open `listenToAvailableDevices()` streams. */
  listeners: number;
  /** Number of connections in progress. */
  pauses: number;
  /** Start times of the recent native scans, for the Android limit. */
  startTimes: number[];
  /** After an Android scan throttle error, no scan can start before this time. */
  throttledUntil: number;
  /** True on Android: limit the scan starts to ANDROID_SCAN_START_LIMIT in ANDROID_SCAN_START_WINDOW. */
  limitScanStarts: boolean;
};

/** What the machine does outside itself: native calls and the device list. */
export type BleScanMachineEffects = {
  /** Calls startDeviceScan. */
  startNativeScan: (
    onDevice: (device: Device) => void,
    onError: (error: unknown) => void,
  ) => void;
  /** Calls stopDeviceScan. */
  stopNativeScan: () => void;
  /** A native scan started: send the known devices to the listeners at once. */
  onScanStarted: () => void;
  onScanResult: (device: Device) => void;
  onTick: () => void;
  /** A scan error that is not the Android scan throttle: send it to all the listeners and remove them. */
  onScanError: (error: unknown) => void;
  /** The scan stopped with no listener left. */
  forgetDevices: () => void;
};

/** Earliest time when Android allows a new scan start. */
function nextAllowedStartAt(context: BleScanContext, now: number): number {
  const recentStarts = context.startTimes.filter(
    (startTime) => now - startTime < ANDROID_SCAN_START_WINDOW,
  );
  const oldestCountedStart = recentStarts.at(-ANDROID_SCAN_START_LIMIT);
  const limitEndsAt =
    context.limitScanStarts && oldestCountedStart !== undefined
      ? oldestCountedStart +
        ANDROID_SCAN_START_WINDOW +
        ANDROID_SCAN_START_MARGIN
      : 0;
  return Math.max(limitEndsAt, context.throttledUntil);
}

/**
 * True for the error that react-native-ble-plx sends when Android refuses a
 * scan start because the app started too many scans (ScanStartFailed,
 * "Undocumented scan throttle").
 */
export function isScanThrottleError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "reason" in error &&
    typeof error.reason === "string" &&
    /scan throttle/i.test(error.reason)
  );
}

/**
 * The lifecycle of the native BLE scan, shared by all the listeners of
 * `listenToAvailableDevices()`.
 *
 * The native scan runs in the `running` state, as an invoked actor: it starts
 * when the machine enters `running` and stops when it leaves it. Results from
 * a stopped scan are ignored.
 */
export function createBleScanMachine(effects: BleScanMachineEffects) {
  return setup({
    types: {} as {
      context: BleScanContext;
      events: BleScanEvent;
      input: { limitScanStarts: boolean };
    },
    actors: {
      nativeScan: fromCallback<BleScanEvent>(({ sendBack }) => {
        effects.startNativeScan(
          (device) => sendBack({ type: "SCAN_RESULT", device }),
          (error) => sendBack({ type: "SCAN_ERROR", error }),
        );
        const ticker = setInterval(
          () => sendBack({ type: "TICK" }),
          IDLE_UPDATE_INTERVAL,
        );
        return () => {
          clearInterval(ticker);
          effects.stopNativeScan();
        };
      }),
    },
    // Guards run before the actions of their transition: the counts are
    // the ones before the event.
    guards: {
      hasListeners: ({ context }) => context.listeners > 0,
      isLastListener: ({ context }) => context.listeners === 1,
      noConnectionInProgress: ({ context }) => context.pauses === 0,
      isLastConnection: ({ context }) => context.pauses === 1,
      androidAllowsStart: ({ context }) =>
        nextAllowedStartAt(context, Date.now()) <= Date.now(),
      isScanThrottleError: ({ event }) =>
        event.type === "SCAN_ERROR" && isScanThrottleError(event.error),
    },
    delays: {
      scanStopDelay: SCAN_STOP_DELAY,
      untilStartAllowed: ({ context }) =>
        Math.max(0, nextAllowedStartAt(context, Date.now()) - Date.now()),
    },
    actions: {
      addListener: assign({
        listeners: ({ context }) => context.listeners + 1,
      }),
      removeListener: assign({
        listeners: ({ context }) => context.listeners - 1,
      }),
      removeAllListeners: assign({ listeners: 0 }),
      addPause: assign({ pauses: ({ context }) => context.pauses + 1 }),
      removePause: assign({ pauses: ({ context }) => context.pauses - 1 }),
      recordStart: assign({
        startTimes: ({ context }) => {
          const now = Date.now();
          return [
            ...context.startTimes.filter(
              (startTime) => now - startTime < ANDROID_SCAN_START_WINDOW,
            ),
            now,
          ];
        },
      }),
      setThrottledUntil: assign({
        throttledUntil: () => Date.now() + ANDROID_SCAN_START_WINDOW,
      }),
      forgetDevicesIfNoListener: ({ context }) => {
        if (context.listeners === 0) effects.forgetDevices();
      },
      notifyScanStarted: () => effects.onScanStarted(),
      notifyScanResult: ({ event }) => {
        if (event.type === "SCAN_RESULT") effects.onScanResult(event.device);
      },
      notifyTick: () => effects.onTick(),
      sendErrorToListeners: ({ event }) => {
        if (event.type === "SCAN_ERROR") effects.onScanError(event.error);
      },
    },
  }).createMachine({
    id: "bleScan",
    context: ({ input }) => ({
      listeners: 0,
      pauses: 0,
      startTimes: [],
      throttledUntil: 0,
      limitScanStarts: input.limitScanStarts,
    }),
    // Fallbacks: in a state that does not change on these events, they only
    // update the counts.
    on: {
      LISTENER_ADDED: { actions: "addListener" },
      LISTENER_REMOVED: { actions: "removeListener" },
      PAUSE: { actions: "addPause" },
      RESUME: { actions: "removePause" },
      STOP: { target: ".stopped" },
    },
    initial: "stopped",
    states: {
      /** The native scan does not run. */
      stopped: {
        entry: "forgetDevicesIfNoListener",
        on: {
          LISTENER_ADDED: [
            {
              guard: and(["noConnectionInProgress", "androidAllowsStart"]),
              target: "running",
              actions: "addListener",
            },
            {
              guard: "noConnectionInProgress",
              target: "waitingToStart",
              actions: "addListener",
            },
          ],
          RESUME: [
            {
              guard: and([
                "isLastConnection",
                "hasListeners",
                "androidAllowsStart",
              ]),
              target: "running",
              actions: "removePause",
            },
            {
              guard: and(["isLastConnection", "hasListeners"]),
              target: "waitingToStart",
              actions: "removePause",
            },
          ],
        },
      },
      /** A scan is necessary, but Android does not allow a new scan start yet. */
      waitingToStart: {
        // The wait ends when Android allows the start.
        after: { untilStartAllowed: "running" },
        on: {
          LISTENER_REMOVED: {
            guard: "isLastListener",
            target: "stopped",
            actions: "removeListener",
          },
          PAUSE: { target: "stopped", actions: "addPause" },
        },
      },
      /** The native scan runs. */
      running: {
        entry: ["recordStart", "notifyScanStarted"],
        invoke: { src: "nativeScan" },
        on: {
          PAUSE: { target: "stopped", actions: "addPause" },
          SCAN_RESULT: { actions: "notifyScanResult" },
          TICK: { actions: "notifyTick" },
          SCAN_ERROR: [
            {
              guard: and(["isScanThrottleError", "hasListeners"]),
              target: "waitingToStart",
              actions: "setThrottledUntil",
            },
            {
              guard: "isScanThrottleError",
              target: "stopped",
              actions: "setThrottledUntil",
            },
            {
              target: "stopped",
              actions: ["removeAllListeners", "sendErrorToListeners"],
            },
          ],
        },
        initial: "active",
        states: {
          /** At least one listener. */
          active: {
            on: {
              LISTENER_REMOVED: {
                guard: "isLastListener",
                target: "stoppingSoon",
                actions: "removeListener",
              },
            },
          },
          /**
           * The last listener left. The native scan continues for
           * SCAN_STOP_DELAY, so that a listener that comes back reuses it.
           */
          stoppingSoon: {
            after: { scanStopDelay: "#bleScan.stopped" },
            on: {
              LISTENER_ADDED: { target: "active", actions: "addListener" },
            },
          },
        },
      },
    },
  });
}
