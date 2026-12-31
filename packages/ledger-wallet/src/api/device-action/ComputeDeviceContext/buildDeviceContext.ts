import {
  type Application,
  bytesToBlocks,
  type DeviceModelId,
  type GetDeviceMetadataDAOutput,
  getMemoryConstants,
  type TransportDeviceModel,
} from "@ledgerhq/device-management-kit";

import { type GetCustomLockScreenInfoDAOutput } from "@api/device-action/GetCustomLockScreenInfo/types";
import { type OsUpdate } from "@api/device-action/OsUpdate/Shared/types";

import { type DeviceContext, type DeviceStorage } from "./types";

export type BuildDeviceContextArgs = {
  deviceModel: TransportDeviceModel;
  name: string;
  metadata: GetDeviceMetadataDAOutput;
  customLockScreen: GetCustomLockScreenInfoDAOutput;
  osUpdates: OsUpdate[];
};

/**
 * Compute the storage of the device in blocks. Each element takes a whole
 * number of blocks, e.g. an app of 16 kB on a device with 10 kB blocks takes 2
 * blocks.
 */
export const computeStorage = ({
  deviceModel,
  osVersion,
  osBytes,
  installedApps,
  installedLanguages,
  customLockScreenBytes,
}: {
  deviceModel: TransportDeviceModel;
  osVersion: string;
  osBytes: number | null;
  installedApps: Application[];
  installedLanguages: { size: number }[];
  customLockScreenBytes: number;
}): DeviceStorage => {
  const { blockSize, totalMemoryBlocks } = getMemoryConstants(
    deviceModel,
    osVersion,
  );
  const sumBlocks = (sizes: (number | null | undefined)[]) =>
    sizes.reduce<number>(
      (total, size) => total + bytesToBlocks(size ?? 0, blockSize),
      0,
    );

  const appsBlocks = sumBlocks(installedApps.map((app) => app.bytes));
  const osBlocks = bytesToBlocks(osBytes ?? 0, blockSize);
  const languagesBlocks = sumBlocks(installedLanguages.map((l) => l.size));
  const customLockScreenBlocks = bytesToBlocks(
    customLockScreenBytes,
    blockSize,
  );

  return {
    blockSize,
    totalBlocks: totalMemoryBlocks,
    appsBlocks,
    osBlocks,
    languagesBlocks,
    customLockScreenBlocks,
    freeBlocks: Math.max(
      0,
      totalMemoryBlocks -
        appsBlocks -
        osBlocks -
        languagesBlocks -
        customLockScreenBlocks,
    ),
  };
};

export const buildDeviceContext = ({
  deviceModel,
  name,
  metadata,
  customLockScreen,
  osUpdates,
}: BuildDeviceContextArgs): DeviceContext => {
  const osBytes = metadata.firmwareUpdateContext.currentFirmware.bytes ?? null;
  const osVersion = metadata.firmwareVersion.os;

  return {
    metadata: {
      model: deviceModel.id as DeviceModelId,
      name,
      storage: computeStorage({
        deviceModel,
        osVersion,
        osBytes,
        installedApps: metadata.applications,
        installedLanguages: metadata.installedLanguages,
        customLockScreenBytes: customLockScreen.hasCustomLockScreen
          ? customLockScreen.sizeBytes
          : (metadata.customImage.size ?? 0),
      }),
    },
    firmware: {
      version: osVersion,
      osBytes,
      osUpdates,
    },
    language: {
      available: metadata.catalog.languagePackages,
      installed: metadata.installedLanguages,
    },
    apps: {
      available: metadata.catalog.applications,
      installed: metadata.applications,
      updatable: metadata.applicationsUpdates,
    },
    customLockScreen,
  };
};
