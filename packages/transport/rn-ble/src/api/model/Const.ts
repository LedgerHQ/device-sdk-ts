export const DEFAULT_MTU = 156;
export const CONNECTION_LOST_DELAY = 2e3; // 2s;
/**
 * Delay between the moment the last listener unsubscribes and the moment the
 * native scan stops. A listener that subscribes again within this delay
 * reuses the running scan. Android blocks an app that starts more than about
 * 5 scans in 30 seconds, without any error.
 */
export const SCAN_STOP_DELAY = 1e3; // 1s;
export const BLE_DISCONNECT_TIMEOUT_ANDROID = 15e3; // 15s;
export const BLE_DISCONNECT_TIMEOUT_IOS = 10e3; // 10s;
