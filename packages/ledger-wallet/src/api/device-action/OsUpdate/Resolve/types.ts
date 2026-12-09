import {
  type DeviceActionState,
  type GetOsVersionResponse,
  type GoToDashboardDAError,
  type GoToDashboardDAIntermediateValue,
  type GoToDashboardDARequiredInteraction,
  type ListInstalledAppsDAError,
  type ListInstalledAppsDAIntermediateValue,
  type ListInstalledAppsDARequiredInteraction,
  type UserInteractionRequired,
  type WaitForAppAndVersionDAError,
  type WaitForAppAndVersionDAIntermediateValue,
  type WaitForAppAndVersionDARequiredInteraction,
} from "@ledgerhq/device-management-kit";

import { type OsUpdate } from "@api/device-action/OsUpdate/Shared/types";

import { type ResolveOsUpdatePathDAErrors } from "./ResolveOsUpdatePathDeviceActionErrors";

export type ResolveOsUpdatePathDAInput = {
  unlockTimeout: number;
};

export type ResolveOsUpdatePathDAOutput = {
  osUpdates: OsUpdate[];
  /** Installed apps missing from the catalog of the last OS version of the path */
  deprecatedApps: string[];
};

export type ResolveOsUpdatePathDAError =
  | WaitForAppAndVersionDAError
  | GoToDashboardDAError
  | ListInstalledAppsDAError
  | ResolveOsUpdatePathDAErrors;

export type ResolveOsUpdatePathDAIntermediateValue = (
  | WaitForAppAndVersionDAIntermediateValue
  | GoToDashboardDAIntermediateValue
  | ListInstalledAppsDAIntermediateValue
  | {
      readonly requiredUserInteraction: ResolveOsUpdatePathDARequiredInteraction;
    }
) & {
  step: ResolveOsUpdatePathSteps;
};

export type ResolveOsUpdatePathDARequiredInteraction =
  | WaitForAppAndVersionDARequiredInteraction
  | GoToDashboardDARequiredInteraction
  | ListInstalledAppsDARequiredInteraction
  | UserInteractionRequired.None;

export type ResolveOsUpdatePathDAInternalState = {
  error: ResolveOsUpdatePathDAError | null;
  currentApp: string | null;
  getOsVersionResponse: GetOsVersionResponse | null;
  installedApps: string[];
  osUpdates: OsUpdate[];
  deprecatedApps: string[];
};

export type ResolveOsUpdatePathDAState = DeviceActionState<
  ResolveOsUpdatePathDAOutput,
  ResolveOsUpdatePathDAError,
  ResolveOsUpdatePathDAIntermediateValue
>;

export enum ResolveOsUpdatePathSteps {
  Idle = "idle",
  WaitForAppAndVersion = "waitForAppAndVersion",
  GoToDashboard = "goToDashboard",
  GetOsVersion = "getOsVersion",
  ListInstalledApps = "listInstalledApps",
  ResolveOsUpdatePath = "resolveOsUpdatePath",
}
