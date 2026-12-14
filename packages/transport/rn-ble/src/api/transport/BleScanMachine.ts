import { type Device } from "react-native-ble-plx";
import { and, assign, fromCallback, not, setup } from "xstate";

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
  /** Number of connections in progress: they can overlap. */
  connections: number;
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
  /** No listener is left: the next scan starts with an empty device list. */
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
 * States:
 * - idle: no listener, no connection in progress. No native scan.
 * - paused: at least one connection in progress (BLE connect or
 *   reconnection), with or without listeners. No native scan: on Android, a
 *   scan during a connection is a known cause of failed connections.
 * - waitingToStart: listeners, no connection, but Android does not allow a
 *   new scan start yet. No native scan.
 * - running: the native scan runs, as an invoked actor. It starts when the
 *   machine enters `running` and stops when it leaves it. Results from a
 *   stopped scan are ignored.
 *   - active: at least one listener.
 *   - stoppingSoon: no listener left. The scan continues for
 *     SCAN_STOP_DELAY, so that a listener that comes back reuses it.
 *
 * Every transition has an event. The context counts the listeners and the
 * connections, because there can be several of each. In a state with no
 * transition for LISTENER_ADDED, LISTENER_REMOVED, PAUSE or RESUME, the event
 * only updates the count.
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
      /** At least one listener. */
      hasListeners: ({ context }) => context.listeners > 0,
      /** The listener that leaves is the last one. */
      noOtherListener: ({ context }) => context.listeners === 1,
      /** At least one connection in progress. */
      hasConnections: ({ context }) => context.connections > 0,
      /** The connection that ends is the last one: connections can overlap. */
      noOtherConnection: ({ context }) => context.connections === 1,
      /** Android allows a new scan start now (always true on iOS). */
      startAllowed: ({ context }) =>
        nextAllowedStartAt(context, Date.now()) <= Date.now(),
      /** The scan error is the Android scan throttle. */
      isThrottleError: ({ event }) =>
        event.type === "SCAN_ERROR" && isScanThrottleError(event.error),
    },
    delays: {
      scanStopDelay: SCAN_STOP_DELAY,
      startWait: ({ context }) =>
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
      addConnection: assign({
        connections: ({ context }) => context.connections + 1,
      }),
      removeConnection: assign({
        connections: ({ context }) => context.connections - 1,
      }),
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
      forgetDevices: () => effects.forgetDevices(),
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
      connections: 0,
      startTimes: [],
      throttledUntil: 0,
      limitScanStarts: input.limitScanStarts,
    }),
    // Fallbacks for the states that do not change on these events.
    on: {
      LISTENER_ADDED: { actions: "addListener" },
      LISTENER_REMOVED: { actions: "removeListener" },
      PAUSE: { actions: "addConnection" },
      RESUME: { actions: "removeConnection" },
      STOP: [
        { guard: "hasConnections", target: ".paused" },
        { guard: not("hasConnections"), target: ".idle" },
      ],
    },
    initial: "idle",
    states: {
      idle: {
        entry: "forgetDevices",
        on: {
          LISTENER_ADDED: [
            {
              guard: "startAllowed",
              target: "running",
              actions: "addListener",
            },
            {
              guard: not("startAllowed"),
              target: "waitingToStart",
              actions: "addListener",
            },
          ],
          PAUSE: { target: "paused", actions: "addConnection" },
        },
      },
      paused: {
        entry: "forgetDevicesIfNoListener",
        on: {
          RESUME: [
            {
              guard: and(["noOtherConnection", "hasListeners", "startAllowed"]),
              target: "running",
              actions: "removeConnection",
            },
            {
              guard: and([
                "noOtherConnection",
                "hasListeners",
                not("startAllowed"),
              ]),
              target: "waitingToStart",
              actions: "removeConnection",
            },
            {
              guard: and(["noOtherConnection", not("hasListeners")]),
              target: "idle",
              actions: "removeConnection",
            },
          ],
        },
      },
      waitingToStart: {
        // The wait ends when Android allows the start.
        after: { startWait: "running" },
        on: {
          LISTENER_REMOVED: {
            guard: "noOtherListener",
            target: "idle",
            actions: "removeListener",
          },
          PAUSE: { target: "paused", actions: "addConnection" },
        },
      },
      running: {
        entry: ["recordStart", "notifyScanStarted"],
        invoke: { src: "nativeScan" },
        on: {
          PAUSE: { target: "paused", actions: "addConnection" },
          SCAN_RESULT: { actions: "notifyScanResult" },
          TICK: { actions: "notifyTick" },
          SCAN_ERROR: [
            {
              guard: and(["isThrottleError", "hasListeners"]),
              target: "waitingToStart",
              actions: "setThrottledUntil",
            },
            {
              guard: and(["isThrottleError", not("hasListeners")]),
              target: "idle",
              actions: "setThrottledUntil",
            },
            {
              guard: not("isThrottleError"),
              target: "idle",
              actions: ["sendErrorToListeners", "removeAllListeners"],
            },
          ],
        },
        initial: "active",
        states: {
          active: {
            on: {
              LISTENER_REMOVED: {
                guard: "noOtherListener",
                target: "stoppingSoon",
                actions: "removeListener",
              },
            },
          },
          stoppingSoon: {
            after: { scanStopDelay: "#bleScan.idle" },
            on: {
              LISTENER_ADDED: { target: "active", actions: "addListener" },
            },
          },
        },
      },
    },
  });
}
