export enum SecureChannelErrorType {
  AppAlreadyInstalled = "AppAlreadyInstalled",
  DeviceLocked = "DeviceLocked",
  OutOfMemory = "OutOfMemory",
  RefusedByUser = "RefusedByUser",
  /** The WebSocket could not be created. */
  InvalidConnection = "InvalidConnection",
  /** The WebSocket reported an error, usually a network failure. */
  WebSocketError = "WebSocketError",
  /** The WebSocket closed before the end of the exchange. */
  WebSocketClosed = "WebSocketClosed",
  /** The server sent an `ERROR` query. */
  ServerError = "ServerError",
  /** The server sent a message that is not a valid query. */
  InvalidServerMessage = "InvalidServerMessage",
  /** The server sent an invalid APDU or invalid bulk data. */
  InvalidServerData = "InvalidServerData",
  /** The transport failed to send an APDU to the device. */
  Transport = "Transport",
  /** The device answered with a status word that has no specific type. */
  UnknownStatusWord = "UnknownStatusWord",
  Unknown = "Unknown",
}
