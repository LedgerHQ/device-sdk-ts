import { describe, expect, it } from "vitest";

import {
  AppAlreadyInstalledDAError,
  DeviceLockedError,
  OutOfMemoryDAError,
  RefusedByUserDAError,
  UnknownDAError,
} from "@api/device-action/os/Errors";
import { SecureChannelErrorType } from "@api/secure-channel/SecureChannelErrorType";

import { SecureChannelError } from "./Errors";

type MappedErrorCase = [
  SecureChannelErrorType,
  new (...args: never[]) => unknown,
];

const causeTypes = [
  SecureChannelErrorType.InvalidConnection,
  SecureChannelErrorType.WebSocketError,
  SecureChannelErrorType.WebSocketClosed,
  SecureChannelErrorType.ServerError,
  SecureChannelErrorType.InvalidServerMessage,
  SecureChannelErrorType.InvalidServerData,
  SecureChannelErrorType.Transport,
  SecureChannelErrorType.UnknownStatusWord,
];

describe("SecureChannelError", () => {
  it("should default to the Unknown type", () => {
    expect(new SecureChannelError("error").errorType).toBe(
      SecureChannelErrorType.Unknown,
    );
  });

  describe("mapDAErrors", () => {
    it.each<MappedErrorCase>([
      [SecureChannelErrorType.DeviceLocked, DeviceLockedError],
      [SecureChannelErrorType.RefusedByUser, RefusedByUserDAError],
    ])("should map %s to its device action error", (errorType, errorClass) => {
      expect(
        new SecureChannelError("error", errorType).mapDAErrors(),
      ).toBeInstanceOf(errorClass);
    });

    it.each([
      SecureChannelErrorType.Unknown,
      SecureChannelErrorType.AppAlreadyInstalled,
      SecureChannelErrorType.OutOfMemory,
      ...causeTypes,
    ])("should keep the SecureChannelError for %s", (errorType) => {
      const error = new SecureChannelError("error", errorType);

      expect(error.mapDAErrors()).toBe(error);
    });
  });

  describe("mapInstallDAErrors", () => {
    it.each<MappedErrorCase>([
      [SecureChannelErrorType.DeviceLocked, DeviceLockedError],
      [SecureChannelErrorType.RefusedByUser, RefusedByUserDAError],
      [SecureChannelErrorType.AppAlreadyInstalled, AppAlreadyInstalledDAError],
      [SecureChannelErrorType.OutOfMemory, OutOfMemoryDAError],
    ])("should map %s to its device action error", (errorType, errorClass) => {
      expect(
        new SecureChannelError("error", errorType).mapInstallDAErrors(),
      ).toBeInstanceOf(errorClass);
    });

    it.each([SecureChannelErrorType.Unknown, ...causeTypes])(
      "should keep the SecureChannelError for %s",
      (errorType) => {
        const error = new SecureChannelError("error", errorType);

        expect(error.mapInstallDAErrors()).toBe(error);
      },
    );
  });

  describe("mapUpdateFirmwareDAErrors", () => {
    it.each<MappedErrorCase>([
      [SecureChannelErrorType.OutOfMemory, OutOfMemoryDAError],
      [SecureChannelErrorType.DeviceLocked, DeviceLockedError],
      [SecureChannelErrorType.RefusedByUser, RefusedByUserDAError],
      [SecureChannelErrorType.Unknown, UnknownDAError],
      ...causeTypes.map(
        (errorType): MappedErrorCase => [errorType, UnknownDAError],
      ),
    ])("should map %s to its device action error", (errorType, errorClass) => {
      expect(
        new SecureChannelError("error", errorType).mapUpdateFirmwareDAErrors(),
      ).toBeInstanceOf(errorClass);
    });

    it("should keep the SecureChannelError for AppAlreadyInstalled", () => {
      const error = new SecureChannelError(
        "error",
        SecureChannelErrorType.AppAlreadyInstalled,
      );

      expect(error.mapUpdateFirmwareDAErrors()).toBe(error);
    });
  });

  describe("mapFlashMcuDAErrors", () => {
    it.each<MappedErrorCase>([
      [SecureChannelErrorType.DeviceLocked, DeviceLockedError],
      [SecureChannelErrorType.Unknown, UnknownDAError],
      ...causeTypes.map(
        (errorType): MappedErrorCase => [errorType, UnknownDAError],
      ),
    ])("should map %s to its device action error", (errorType, errorClass) => {
      expect(
        new SecureChannelError("error", errorType).mapFlashMcuDAErrors(),
      ).toBeInstanceOf(errorClass);
    });

    it.each([
      SecureChannelErrorType.AppAlreadyInstalled,
      SecureChannelErrorType.OutOfMemory,
      SecureChannelErrorType.RefusedByUser,
    ])("should keep the SecureChannelError for %s", (errorType) => {
      const error = new SecureChannelError("error", errorType);

      expect(error.mapFlashMcuDAErrors()).toBe(error);
    });
  });
});
