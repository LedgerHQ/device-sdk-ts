export const DEFAULT_MTU = 156;
export const CONNECTION_LOST_DELAY = 2e3; // 2s;
/**
 * Delay between the moment the last listener unsubscribes and the moment the
 * native scan stops. A listener that subscribes within this delay reuses the
 * running scan: no new scan start.
 */
export const SCAN_STOP_DELAY = 2e3; // 2s;
/**
 * While the native scan runs, the listeners get the device list at least this
 * often, even with no scan result, so that a device that stopped advertising
 * is removed (CONNECTION_LOST_DELAY).
 */
export const SCAN_TICK_INTERVAL = 1e3; // 1s;
/**
 * Android allows an app to start 5 scans in 30 seconds. After an Android scan
 * throttle error, the scan starts again at the retry date of the error, at
 * most this long after the error.
 */
export const ANDROID_SCAN_THROTTLE_MAX_WAIT = 30e3; // 30s;
/**
 * Added to the retry date of an Android scan throttle error. The date has a
 * precision of 1 second.
 */
export const ANDROID_SCAN_THROTTLE_MARGIN = 1e3; // 1s;
export const BLE_DISCONNECT_TIMEOUT_ANDROID = 15e3; // 15s;
export const BLE_DISCONNECT_TIMEOUT_IOS = 10e3; // 10s;
