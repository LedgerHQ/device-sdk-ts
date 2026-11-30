import {
  AppAlreadyInstalledDAError,
  DeviceLockedError,
  OutOfMemoryDAError,
  RefusedByUserDAError,
  UnknownDAError,
} from "@api/device-action/os/Errors";
import type { DmkError } from "@api/Error";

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

/**
 * Errors that can possibly occur during a secure channel operation
 */
export type SecureChannelDAErrors =
  | SecureChannelError
  | DeviceLockedError
  | RefusedByUserDAError;

/**
 * Errors that can possibly occur during a secure channel install operation
 * such as installApp or installFirmware
 */
export type SecureChannelInstallDAErrors =
  | SecureChannelError
  | AppAlreadyInstalledDAError
  | OutOfMemoryDAError
  | DeviceLockedError
  | RefusedByUserDAError;

/**
 * Errors that can possibly occur during a secure channel update firmware operation
 */
export type SecureChannelUpdateFirmwareDAErrors =
  | SecureChannelError
  | OutOfMemoryDAError
  | DeviceLockedError
  | RefusedByUserDAError
  | UnknownDAError;

export type SecureChannelFlashMcuDAErrors =
  | SecureChannelError
  | DeviceLockedError
  | UnknownDAError;

export class WebSocketConnectionError implements DmkError {
  _tag = "WebSocketConnectionError";
  originalError?: unknown;

  constructor(public readonly error: unknown) {
    this.originalError = error;
  }
}

export class SecureChannelError implements DmkError {
  _tag = "SecureChannelError";
  originalError?: unknown;

  constructor(
    public readonly error: unknown,
    public readonly errorType: SecureChannelErrorType = SecureChannelErrorType.Unknown,
  ) {
    this.originalError = error;
  }

  mapDAErrors(): SecureChannelDAErrors {
    switch (this.errorType) {
      case SecureChannelErrorType.DeviceLocked:
        return new DeviceLockedError();
      case SecureChannelErrorType.RefusedByUser:
        return new RefusedByUserDAError();
      default:
        return this;
    }
  }

  mapInstallDAErrors(): SecureChannelInstallDAErrors {
    switch (this.errorType) {
      case SecureChannelErrorType.DeviceLocked:
        return new DeviceLockedError();
      case SecureChannelErrorType.RefusedByUser:
        return new RefusedByUserDAError();
      case SecureChannelErrorType.AppAlreadyInstalled:
        return new AppAlreadyInstalledDAError();
      case SecureChannelErrorType.OutOfMemory:
        return new OutOfMemoryDAError();
      default:
        return this;
    }
  }

  mapUpdateFirmwareDAErrors(): SecureChannelUpdateFirmwareDAErrors {
    switch (this.errorType) {
      case SecureChannelErrorType.OutOfMemory:
        return new OutOfMemoryDAError();
      case SecureChannelErrorType.DeviceLocked:
        return new DeviceLockedError();
      case SecureChannelErrorType.RefusedByUser:
        return new RefusedByUserDAError();
      case SecureChannelErrorType.AppAlreadyInstalled:
        return this;
      default:
        return new UnknownDAError();
    }
  }

  mapFlashMcuDAErrors(): SecureChannelFlashMcuDAErrors {
    switch (this.errorType) {
      case SecureChannelErrorType.DeviceLocked:
        return new DeviceLockedError();
      case SecureChannelErrorType.AppAlreadyInstalled:
      case SecureChannelErrorType.OutOfMemory:
      case SecureChannelErrorType.RefusedByUser:
        return this;
      default:
        return new UnknownDAError();
    }
  }
}
