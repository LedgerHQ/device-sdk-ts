export const DEFAULT_MTU = 156;
export const CONNECTION_LOST_DELAY = 2e3; // 2s;
/**
 * Delay between the moment the last listener unsubscribes and the moment the
 * native scan stops. A listener that subscribes again within this delay
 * reuses the running scan, which does not count as a new scan start.
 */
export const SCAN_STOP_DELAY = 1e3; // 1s;
/**
 * Android (7.0 and later) allows an app to start ANDROID_SCAN_START_LIMIT
 * scans in ANDROID_SCAN_START_WINDOW. react-native-ble-plx (RxAndroidBle)
 * refuses the next start with a ScanStartFailed error ("Undocumented scan
 * throttle").
 */
export const ANDROID_SCAN_START_LIMIT = 5;
export const ANDROID_SCAN_START_WINDOW = 30e3; // 30s;
/**
 * Added to the time when a new scan start is allowed: the native side records
 * the start time a little later than the transport.
 */
export const ANDROID_SCAN_START_MARGIN = 500; // 0.5s;
export const BLE_DISCONNECT_TIMEOUT_ANDROID = 15e3; // 15s;
export const BLE_DISCONNECT_TIMEOUT_IOS = 10e3; // 10s;
