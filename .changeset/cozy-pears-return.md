---
"@ledgerhq/device-transport-kit-react-native-ble": minor
---

Keep BLE discovery running while a device connects or reconnects. The scan pauses during the connection and starts again when the connection is done, and `listenToAvailableDevices()` streams stay open and keep their last list. Breaking: these streams no longer complete when a connection starts, and the scan now stops 1 second after the last listener unsubscribes. `stopDiscovering()` still completes every open stream.
