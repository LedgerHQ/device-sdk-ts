---
"@ledgerhq/device-transport-kit-react-native-ble": minor
---

Keep BLE discovery running while a device connects or reconnects. The scan pauses during the connection and starts again when the connection is done, and `listenToAvailableDevices()` streams stay open and keep their last list. After an Android "scan throttle" error (more than 5 scan starts in 30 seconds), the scan tries to start again every second until Android allows it, and the listeners do not get the error. Breaking: these streams no longer complete when a connection starts, `stopDiscovering()` does nothing, and unsubscribing from `listenToAvailableDevices()` is what stops the scan (2 seconds after the last listener unsubscribes).
