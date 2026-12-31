import {
  type Application,
  type DeviceActionState,
  type DeviceModelId,
  type GenuineCheckDAError,
  type GetDeviceMetadataDAError,
  type GetDeviceMetadataDAIntermediateValue,
  type GetDeviceMetadataDAOutput,
  type GetOsVersionResponse,
  type GoToDashboardDAError,
  type GoToDashboardDAIntermediateValue,
  type GoToDashboardDARequiredInteraction,
  type InstalledLanguagePackage,
  type LanguagePackage,
  type UserInteractionRequired,
  type WaitForAppAndVersionDAError,
  type WaitForAppAndVersionDAIntermediateValue,
  type WaitForAppAndVersionDARequiredInteraction,
} from "@ledgerhq/device-management-kit";

import { type GetCustomLockScreenInfoDAError } from "@api/device-action/GetCustomLockScreenInfo/types";
import { type GetCustomLockScreenInfoDAOutput } from "@api/device-action/GetCustomLockScreenInfo/types";
import { type ResolveOsUpdatePathDAError } from "@api/device-action/OsUpdate/Resolve/types";
import { type OsUpdate } from "@api/device-action/OsUpdate/Shared/types";

import { type ComputeDeviceContextDAErrors } from "./ComputeDeviceContextDeviceActionErrors";

export type ComputeDeviceContextDAInput = {
  /** Time to wait for the user to unlock the device, in milliseconds */
  unlockTimeout?: number;
};

/**
 * Storage of the device, everything expressed in memory blocks.
 * `blockSize` is in bytes and depends on the model and the OS version.
 */
export type DeviceStorage = {
  blockSize: number;
  totalBlocks: number;
  /** Blocks used by the installed apps */
  appsBlocks: number;
  /** Blocks used by the OS */
  osBlocks: number;
  /** Blocks used by the installed language packs */
  languagesBlocks: number;
  /** Blocks used by the custom lock screen */
  customLockScreenBlocks: number;
  /** Blocks left on the device */
  freeBlocks: number;
};

export type DeviceContext = {
  metadata: {
    model: DeviceModelId;
    name: string;
    storage: DeviceStorage;
  };
  firmware: {
    /** OS version currently installed */
    version: string;
    /** Size of the OS in bytes, null when unknown */
    osBytes: number | null;
    /** Update path to the latest OS, empty when the device is up to date */
    osUpdates: OsUpdate[];
  };
  language: {
    available: LanguagePackage[];
    installed: InstalledLanguagePackage[];
  };
  apps: {
    available: Application[];
    installed: Application[];
    updatable: Application[];
  };
  customLockScreen: GetCustomLockScreenInfoDAOutput;
};

export type ComputeDeviceContextBlockedReason =
  | "unseeded"
  | "bootloader_mode"
  | "osu_mode"
  | "counterfeit";

export type ComputeDeviceContextDAOutput =
  | { outcome: "ready"; context: DeviceContext }
  | { outcome: "blocked"; reason: ComputeDeviceContextBlockedReason };

export type ComputeDeviceContextDAError =
  | WaitForAppAndVersionDAError
  | GoToDashboardDAError
  | GenuineCheckDAError
  | GetDeviceMetadataDAError
  | GetCustomLockScreenInfoDAError
  | ResolveOsUpdatePathDAError
  | ComputeDeviceContextDAErrors;

export type ComputeDeviceContextDARequiredInteraction =
  | WaitForAppAndVersionDARequiredInteraction
  | GoToDashboardDARequiredInteraction
  | GetDeviceMetadataDAIntermediateValue["requiredUserInteraction"]
  | UserInteractionRequired.None
  | UserInteractionRequired.UnlockDevice
  | UserInteractionRequired.AllowSecureConnection;

export type ComputeDeviceContextDAIntermediateValue = (
  | WaitForAppAndVersionDAIntermediateValue
  | GoToDashboardDAIntermediateValue
  | GetDeviceMetadataDAIntermediateValue
  | {
      readonly requiredUserInteraction: ComputeDeviceContextDARequiredInteraction;
    }
) & {
  step: ComputeDeviceContextSteps;
};

export type ComputeDeviceContextDAInternalState = {
  error: ComputeDeviceContextDAError | null;
  currentApp: string | null;
  getOsVersionResponse: GetOsVersionResponse | null;
  blockedReason: ComputeDeviceContextBlockedReason | null;
  name: string | null;
  metadata: GetDeviceMetadataDAOutput | null;
  customLockScreen: GetCustomLockScreenInfoDAOutput | null;
  osUpdates: OsUpdate[];
};

export type ComputeDeviceContextDAState = DeviceActionState<
  ComputeDeviceContextDAOutput,
  ComputeDeviceContextDAError,
  ComputeDeviceContextDAIntermediateValue
>;

export enum ComputeDeviceContextSteps {
  Idle = "idle",
  WaitForAppAndVersion = "waitForAppAndVersion",
  GoToDashboard = "goToDashboard",
  GetOsVersion = "getOsVersion",
  GenuineCheck = "genuineCheck",
  GetDeviceName = "getDeviceName",
  GetDeviceMetadata = "getDeviceMetadata",
  GetCustomLockScreenInfo = "getCustomLockScreenInfo",
  ResolveOsUpdatePath = "resolveOsUpdatePath",
}
