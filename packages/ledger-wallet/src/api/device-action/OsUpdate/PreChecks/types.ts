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

import { type GetDeprecatedAppsDAErrors } from "./GetDeprecatedAppsDeviceActionErrors";

export type GetDeprecatedAppsDAInput = {
  unlockTimeout: number;
  /** OS version reached at the end of the update path */
  targetOsVersion: string;
};

/** Installed apps missing from the catalog of the target OS version */
export type GetDeprecatedAppsDAOutput = string[];

export type GetDeprecatedAppsDAError =
  | WaitForAppAndVersionDAError
  | GoToDashboardDAError
  | ListInstalledAppsDAError
  | GetDeprecatedAppsDAErrors;

export type GetDeprecatedAppsDAIntermediateValue = (
  | WaitForAppAndVersionDAIntermediateValue
  | GoToDashboardDAIntermediateValue
  | ListInstalledAppsDAIntermediateValue
  | {
      readonly requiredUserInteraction: GetDeprecatedAppsDARequiredInteraction;
    }
) & {
  step: GetDeprecatedAppsSteps;
};

export type GetDeprecatedAppsDARequiredInteraction =
  | WaitForAppAndVersionDARequiredInteraction
  | GoToDashboardDARequiredInteraction
  | ListInstalledAppsDARequiredInteraction
  | UserInteractionRequired.None;

export type GetDeprecatedAppsDAInternalState = {
  error: GetDeprecatedAppsDAError | null;
  currentApp: string | null;
  getOsVersionResponse: GetOsVersionResponse | null;
  installedApps: string[];
  deprecatedApps: string[];
};

export type GetDeprecatedAppsDAState = DeviceActionState<
  GetDeprecatedAppsDAOutput,
  GetDeprecatedAppsDAError,
  GetDeprecatedAppsDAIntermediateValue
>;

export enum GetDeprecatedAppsSteps {
  Idle = "idle",
  WaitForAppAndVersion = "waitForAppAndVersion",
  GoToDashboard = "goToDashboard",
  GetOsVersion = "getOsVersion",
  ListInstalledApps = "listInstalledApps",
  GetDeprecatedApps = "getDeprecatedApps",
}
