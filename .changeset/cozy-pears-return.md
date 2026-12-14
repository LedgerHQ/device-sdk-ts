---
"@ledgerhq/device-transport-kit-react-native-ble": minor
---

Keep BLE discovery running while a device connects or reconnects. The scan pauses during the connection and starts again when the connection is done, and `listenToAvailableDevices()` streams stay open and keep their last list. On Android, the transport starts at most 5 scans in 30 seconds, and after an Android "scan throttle" error it starts the scan again 30 seconds later instead of sending the error to the listeners. Breaking: these streams no longer complete when a connection starts, `stopDiscovering()` does nothing, and unsubscribing from `listenToAvailableDevices()` is what stops the scan (2 seconds after the last listener unsubscribes).
