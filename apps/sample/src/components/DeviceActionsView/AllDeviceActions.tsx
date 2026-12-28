import React from "react";
import { useMemo } from "react";
import {
  type GenuineCheckDAError,
  type GenuineCheckDAInput,
  type GenuineCheckDAIntermediateValue,
  type GenuineCheckDAOutput,
  GenuineCheckDeviceAction,
  type GetDeviceMetadataDAError,
  type GetDeviceMetadataDAInput,
  type GetDeviceMetadataDAIntermediateValue,
  type GetDeviceMetadataDAOutput,
  GetDeviceMetadataDeviceAction,
  type GetDeviceStatusDAError,
  type GetDeviceStatusDAInput,
  type GetDeviceStatusDAIntermediateValue,
  type GetDeviceStatusDAOutput,
  GetDeviceStatusDeviceAction,
  type GoToDashboardDAError,
  type GoToDashboardDAInput,
  type GoToDashboardDAIntermediateValue,
  type GoToDashboardDAOutput,
  GoToDashboardDeviceAction,
  type InstallAppDAError,
  type InstallAppDAInput,
  type InstallAppDAIntermediateValue,
  type InstallAppDAOutput,
  InstallAppDeviceAction,
  type InstallLanguagePackageDAError,
  type InstallLanguagePackageDAInput,
  type InstallLanguagePackageDAIntermediateValue,
  type InstallLanguagePackageDAOutput,
  InstallLanguagePackageDeviceAction,
  type InstallOrUpdateAppsDAError,
  type InstallOrUpdateAppsDAIntermediateValue,
  type InstallOrUpdateAppsDAOutput,
  InstallOrUpdateAppsDeviceAction,
  type ListAppsDAError,
  type ListAppsDAInput,
  type ListAppsDAIntermediateValue,
  type ListAppsDAOutput,
  ListAppsDeviceAction,
  type ListAppsWithMetadataDAError,
  type ListAppsWithMetadataDAInput,
  type ListAppsWithMetadataDAIntermediateValue,
  type ListAppsWithMetadataDAOutput,
  ListAppsWithMetadataDeviceAction,
  type ListInstalledAppsDAError,
  type ListInstalledAppsDAInput,
  type ListInstalledAppsDAIntermediateValue,
  type ListInstalledAppsDAOutput,
  ListInstalledAppsDeviceAction,
  type OpenAppDAError,
  type OpenAppDAInput,
  type OpenAppDAIntermediateValue,
  type OpenAppDAOutput,
  OpenAppDeviceAction,
  type OpenAppWithDependenciesDAError,
  type OpenAppWithDependenciesDAIntermediateValue,
  type OpenAppWithDependenciesDAOutput,
  OpenAppWithDependenciesDeviceAction,
  type UninstallAppDAError,
  type UninstallAppDAInput,
  type UninstallAppDAIntermediateValue,
  type UninstallAppDAOutput,
  UninstallAppDeviceAction,
  type WaitForAppAndVersionDAError,
  type WaitForAppAndVersionDAInput,
  type WaitForAppAndVersionDAIntermediateValue,
  type WaitForAppAndVersionDAOutput,
  WaitForAppAndVersionDeviceAction,
} from "@ledgerhq/device-management-kit";
import {
  type CleanDeviceDAError,
  type CleanDeviceDAInput,
  type CleanDeviceDAIntermediateValue,
  type CleanDeviceDAOutput,
  CleanDeviceDeviceAction,
  type ComputeDeviceContextDAError,
  type ComputeDeviceContextDAInput,
  type ComputeDeviceContextDAIntermediateValue,
  type ComputeDeviceContextDAOutput,
  ComputeDeviceContextDeviceAction,
  type CreateBackupDAError,
  type CreateBackupDAIntermediateValue,
  type CreateBackupDAOutput,
  CreateBackupDeviceAction,
  type FinalFirmware,
  type FlashMcuDAError,
  type FlashMcuDAIntermediateValue,
  type FlashMcuDAOutput,
  FlashMcuDeviceAction,
  type GetDeprecatedAppsDAError,
  type GetDeprecatedAppsDAInput,
  type GetDeprecatedAppsDAIntermediateValue,
  type GetDeprecatedAppsDAOutput,
  GetDeprecatedAppsDeviceAction,
  type InstallOsUpdateDAError,
  type InstallOsUpdateDAIntermediateValue,
  InstallOsUpdateDeviceAction,
  type OsUpdate,
  type ResolveOsUpdatePathDAError,
  type ResolveOsUpdatePathDAInput,
  type ResolveOsUpdatePathDAIntermediateValue,
  type ResolveOsUpdatePathDAOutput,
  ResolveOsUpdatePathDeviceAction,
  type RestoreAppsStorageDAError,
  type RestoreAppsStorageDAIntermediateValue,
  type RestoreAppsStorageDAOutput,
  RestoreAppsStorageDeviceAction,
  type RestoreBackupDAError,
  type RestoreBackupDAIntermediateValue,
  type RestoreBackupDAOutput,
  RestoreBackupDeviceAction,
} from "@ledgerhq/dmk-ledger-wallet";

import { useDmk } from "@/providers/DeviceManagementKitProvider";

import { DeviceActionsList, UNLOCK_TIMEOUT } from "./DeviceActionsList";
import { type DeviceActionProps } from "./DeviceActionTester";

const SECURE_CHANNEL_ICON = "🔒 ";

export const AllDeviceActions: React.FC<{ sessionId: string }> = ({
  sessionId,
}) => {
  const dmk = useDmk();

  const deviceModelId = dmk.getConnectedDevice({
    sessionId,
  }).modelId;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const deviceActions: DeviceActionProps<any, any, any, any>[] = useMemo(
    () => [
      {
        title: "Open app",
        description:
          "Perform all the actions necessary to open an app on the device",
        executeDeviceAction: ({ appName, unlockTimeout }, inspect) => {
          const deviceAction = new OpenAppDeviceAction({
            input: {
              appName,
              unlockTimeout,
            },
            inspect,
          });
          return dmk.executeDeviceAction({
            sessionId,
            deviceAction,
          });
        },
        initialValues: {
          appName: "",
          unlockTimeout: UNLOCK_TIMEOUT,
        },
        deviceModelId,
      } satisfies DeviceActionProps<
        OpenAppDAOutput,
        OpenAppDAInput,
        OpenAppDAError,
        OpenAppDAIntermediateValue
      >,
      {
        title: `${SECURE_CHANNEL_ICON} Open app with dependencies`,
        description:
          "Perform all the actions necessary to open an app on the device and install its dependencies",
        executeDeviceAction: (
          { appName, dependencies, requireLatestFirmware, unlockTimeout },
          inspect,
        ) => {
          const application = { name: appName };
          const dependenciesArray = dependencies
            .split(",")
            .map((app) => ({ name: app.trim() }));
          const deviceAction = new OpenAppWithDependenciesDeviceAction({
            input: {
              application,
              dependencies: dependenciesArray,
              requireLatestFirmware,
              unlockTimeout,
            },
            inspect,
          });
          return dmk.executeDeviceAction({
            sessionId,
            deviceAction,
          });
        },
        initialValues: {
          appName: "Ethereum",
          dependencies: "Uniswap,1inch",
          requireLatestFirmware: false,
          unlockTimeout: UNLOCK_TIMEOUT,
        },
        deviceModelId,
      } satisfies DeviceActionProps<
        OpenAppWithDependenciesDAOutput,
        {
          appName: string;
          dependencies: string;
          requireLatestFirmware: boolean;
          unlockTimeout: number;
        },
        OpenAppWithDependenciesDAError,
        OpenAppWithDependenciesDAIntermediateValue
      >,
      {
        title: "Get device status",
        description:
          "Perform various checks on the device to determine its status",
        executeDeviceAction: (
          { unlockTimeout, allowNonOnboardedDevice },
          inspect,
        ) => {
          const deviceAction = new GetDeviceStatusDeviceAction({
            input: { unlockTimeout, allowNonOnboardedDevice },
            inspect,
          });
          return dmk.executeDeviceAction({
            sessionId,
            deviceAction,
          });
        },
        initialValues: {
          unlockTimeout: UNLOCK_TIMEOUT,
          allowNonOnboardedDevice: true,
        },
        deviceModelId,
      } satisfies DeviceActionProps<
        GetDeviceStatusDAOutput,
        GetDeviceStatusDAInput,
        GetDeviceStatusDAError,
        GetDeviceStatusDAIntermediateValue
      >,
      {
        title: "Go to dashboard",
        description: "Navigate to the dashboard",
        executeDeviceAction: ({ unlockTimeout }, inspect) => {
          const deviceAction = new GoToDashboardDeviceAction({
            input: { unlockTimeout },
            inspect,
          });
          return dmk.executeDeviceAction({
            sessionId,
            deviceAction,
          });
        },
        initialValues: { unlockTimeout: UNLOCK_TIMEOUT },
        deviceModelId,
      } satisfies DeviceActionProps<
        GoToDashboardDAOutput,
        GoToDashboardDAInput,
        GoToDashboardDAError,
        GoToDashboardDAIntermediateValue
      >,
      {
        title: "Wait for app and version",
        description:
          "Wait until the device is unlocked and return the current app and version",
        executeDeviceAction: ({ unlockTimeout }, inspect) => {
          const deviceAction = new WaitForAppAndVersionDeviceAction({
            input: { unlockTimeout },
            inspect,
          });
          return dmk.executeDeviceAction({
            sessionId,
            deviceAction,
          });
        },
        initialValues: { unlockTimeout: UNLOCK_TIMEOUT },
        deviceModelId,
      } satisfies DeviceActionProps<
        WaitForAppAndVersionDAOutput,
        WaitForAppAndVersionDAInput,
        WaitForAppAndVersionDAError,
        WaitForAppAndVersionDAIntermediateValue
      >,
      {
        title: "Install language package",
        description: "Install the language package for the given language",
        executeDeviceAction: ({ unlockTimeout, language }, inspect) => {
          const deviceAction = new InstallLanguagePackageDeviceAction({
            input: { unlockTimeout, language },
            inspect,
          });
          return dmk.executeDeviceAction({
            sessionId,
            deviceAction,
          });
        },
        initialValues: {
          unlockTimeout: UNLOCK_TIMEOUT,
          language: "french",
        },
        deviceModelId,
      } satisfies DeviceActionProps<
        InstallLanguagePackageDAOutput,
        InstallLanguagePackageDAInput,
        InstallLanguagePackageDAError,
        InstallLanguagePackageDAIntermediateValue
      >,
      {
        title: "List apps",
        description: "List all applications installed on the device",
        executeDeviceAction: ({ unlockTimeout }, inspect) => {
          const deviceAction = new ListAppsDeviceAction({
            input: { unlockTimeout },
            inspect,
          });
          return dmk.executeDeviceAction({
            sessionId,
            deviceAction,
          });
        },
        initialValues: { unlockTimeout: UNLOCK_TIMEOUT },
        deviceModelId,
      } satisfies DeviceActionProps<
        ListAppsDAOutput,
        ListAppsDAInput,
        ListAppsDAError,
        ListAppsDAIntermediateValue
      >,
      {
        title: "List apps with metadata",
        description:
          "List all applications installed on the device with additional metadata",
        executeDeviceAction: ({ unlockTimeout }, inspect) => {
          const deviceAction = new ListAppsWithMetadataDeviceAction({
            input: { unlockTimeout },
            inspect,
          });
          return dmk.executeDeviceAction({
            sessionId,
            deviceAction,
          });
        },
        initialValues: { unlockTimeout: UNLOCK_TIMEOUT },
        deviceModelId,
      } satisfies DeviceActionProps<
        ListAppsWithMetadataDAOutput,
        ListAppsWithMetadataDAInput,
        ListAppsWithMetadataDAError,
        ListAppsWithMetadataDAIntermediateValue
      >,
      {
        title: "Get device metadata",
        description: "Fetch lazily all the device metadata",
        executeDeviceAction: (
          { useSecureChannel, forceUpdate, unlockTimeout },
          inspect,
        ) => {
          const deviceAction = new GetDeviceMetadataDeviceAction({
            input: { useSecureChannel, forceUpdate, unlockTimeout },
            inspect,
          });
          return dmk.executeDeviceAction({
            sessionId,
            deviceAction,
          });
        },
        initialValues: {
          useSecureChannel: false,
          forceUpdate: false,
          unlockTimeout: UNLOCK_TIMEOUT,
        },
        deviceModelId,
      } satisfies DeviceActionProps<
        GetDeviceMetadataDAOutput,
        GetDeviceMetadataDAInput,
        GetDeviceMetadataDAError,
        GetDeviceMetadataDAIntermediateValue
      >,
      {
        title: `${SECURE_CHANNEL_ICON} List Installed App`,
        description:
          "Perform all the actions necessary to list installed apps on the device",
        executeDeviceAction: ({ unlockTimeout }, inspect) => {
          const deviceAction = new ListInstalledAppsDeviceAction({
            input: { unlockTimeout },
            inspect,
          });
          return dmk.executeDeviceAction({
            sessionId,
            deviceAction,
          });
        },
        initialValues: { unlockTimeout: UNLOCK_TIMEOUT },
        deviceModelId,
      } satisfies DeviceActionProps<
        ListInstalledAppsDAOutput,
        ListInstalledAppsDAInput,
        ListInstalledAppsDAError,
        ListInstalledAppsDAIntermediateValue
      >,
      {
        title: `${SECURE_CHANNEL_ICON} Install or update applications`,
        description:
          "Perform all the actions necessary to install or update a list of apps on the device by name",
        executeDeviceAction: (
          { applications, allowMissingApplication, unlockTimeout },
          inspect,
        ) => {
          const apps = applications.split(",").map((app) => ({ name: app }));
          const deviceAction = new InstallOrUpdateAppsDeviceAction({
            input: {
              applications: apps,
              allowMissingApplication,
              unlockTimeout,
            },
            inspect,
          });
          return dmk.executeDeviceAction({
            sessionId,
            deviceAction,
          });
        },
        initialValues: {
          applications: "Bitcoin,Ethereum,Solana",
          allowMissingApplication: false,
          unlockTimeout: UNLOCK_TIMEOUT,
        },
        deviceModelId,
      } satisfies DeviceActionProps<
        InstallOrUpdateAppsDAOutput,
        {
          applications: string;
          allowMissingApplication: boolean;
          unlockTimeout: number;
        },
        InstallOrUpdateAppsDAError,
        InstallOrUpdateAppsDAIntermediateValue
      >,
      {
        title: `${SECURE_CHANNEL_ICON} Install App`,
        description:
          "Perform all the actions necessary to install an app on the device by name",
        executeDeviceAction: ({ appName, unlockTimeout }, inspect) => {
          const deviceAction = new InstallAppDeviceAction({
            input: { appName, unlockTimeout },
            inspect,
          });
          return dmk.executeDeviceAction({
            sessionId,
            deviceAction,
          });
        },
        initialValues: { appName: "", unlockTimeout: UNLOCK_TIMEOUT },
        deviceModelId,
      } satisfies DeviceActionProps<
        InstallAppDAOutput,
        InstallAppDAInput,
        InstallAppDAError,
        InstallAppDAIntermediateValue
      >,
      {
        title: `${SECURE_CHANNEL_ICON} Uninstall App`,
        description:
          "Perform all the actions necessary to uninstall an app on the device by name",
        executeDeviceAction: ({ appName, unlockTimeout }, inspect) => {
          const deviceAction = new UninstallAppDeviceAction({
            input: { appName, unlockTimeout },
            inspect,
          });
          return dmk.executeDeviceAction({
            sessionId,
            deviceAction,
          });
        },
        initialValues: { appName: "", unlockTimeout: UNLOCK_TIMEOUT },
        deviceModelId,
      } satisfies DeviceActionProps<
        UninstallAppDAOutput,
        UninstallAppDAInput,
        UninstallAppDAError,
        UninstallAppDAIntermediateValue
      >,
      {
        title: `${SECURE_CHANNEL_ICON} Genuine Check`,
        description:
          "Perform all the actions necessary to check the device's genuineness",
        executeDeviceAction: ({ unlockTimeout }, inspect) => {
          const deviceAction = new GenuineCheckDeviceAction({
            input: { unlockTimeout },
            inspect,
          });
          return dmk.executeDeviceAction({
            sessionId,
            deviceAction,
          });
        },
        initialValues: { unlockTimeout: UNLOCK_TIMEOUT },
        deviceModelId,
      } satisfies DeviceActionProps<
        GenuineCheckDAOutput,
        GenuineCheckDAInput,
        GenuineCheckDAError,
        GenuineCheckDAIntermediateValue
      >,
      {
        title: "Resolve OS update path",
        description: "Resolve the OS update path for the given device",
        executeDeviceAction: ({ unlockTimeout }) => {
          const deviceAction = new ResolveOsUpdatePathDeviceAction({
            input: { unlockTimeout },
          });
          return dmk.executeDeviceAction({
            sessionId,
            deviceAction,
          });
        },
        initialValues: { unlockTimeout: UNLOCK_TIMEOUT },
        deviceModelId,
      } satisfies DeviceActionProps<
        ResolveOsUpdatePathDAOutput,
        ResolveOsUpdatePathDAInput,
        ResolveOsUpdatePathDAError,
        ResolveOsUpdatePathDAIntermediateValue
      >,
      {
        title: `${SECURE_CHANNEL_ICON} Compute device context`,
        description:
          "Gather the device context: metadata, storage, firmware, languages, apps and custom lock screen",
        executeDeviceAction: ({ unlockTimeout }, inspect) => {
          const deviceAction = new ComputeDeviceContextDeviceAction({
            input: { unlockTimeout },
            inspect,
          });
          return dmk.executeDeviceAction({
            sessionId,
            deviceAction,
          });
        },
        initialValues: { unlockTimeout: UNLOCK_TIMEOUT },
        deviceModelId,
      } satisfies DeviceActionProps<
        ComputeDeviceContextDAOutput,
        ComputeDeviceContextDAInput,
        ComputeDeviceContextDAError,
        ComputeDeviceContextDAIntermediateValue
      >,
      {
        title: `${SECURE_CHANNEL_ICON} Get deprecated apps`,
        description:
          "List the installed apps missing from the app catalog of the target OS version",
        executeDeviceAction: ({ unlockTimeout, targetOsVersion }, inspect) => {
          const deviceAction = new GetDeprecatedAppsDeviceAction({
            input: { unlockTimeout, targetOsVersion },
            inspect,
          });
          return dmk.executeDeviceAction({
            sessionId,
            deviceAction,
          });
        },
        initialValues: { unlockTimeout: UNLOCK_TIMEOUT, targetOsVersion: "" },
        labelSelector: {
          targetOsVersion:
            "Target OS version (last final firmware of the update path)",
        },
        validateValues: ({ targetOsVersion }) => targetOsVersion !== "",
        deviceModelId,
      } satisfies DeviceActionProps<
        GetDeprecatedAppsDAOutput,
        GetDeprecatedAppsDAInput,
        GetDeprecatedAppsDAError,
        GetDeprecatedAppsDAIntermediateValue
      >,
      {
        title: `${SECURE_CHANNEL_ICON} Create Backup`,
        description:
          "Perform all the actions necessary to backup the device data before an OS update",
        executeDeviceAction: (
          { skipDeprecatedApps, unlockTimeout },
          inspect,
        ) => {
          const deviceAction = new CreateBackupDeviceAction({
            input: {
              unlockTimeout,
              skipDeprecatedApps: skipDeprecatedApps
                .split(",")
                .map((app) => app.trim())
                .filter((app) => app !== ""),
            },
            inspect,
          });
          return dmk.executeDeviceAction({
            sessionId,
            deviceAction,
          });
        },
        initialValues: {
          skipDeprecatedApps: "",
          unlockTimeout: UNLOCK_TIMEOUT,
        },
        labelSelector: {
          skipDeprecatedApps:
            "Deprecated apps to skip (comma-separated, as returned by Get deprecated apps)",
        },
        deviceModelId,
      } satisfies DeviceActionProps<
        CreateBackupDAOutput,
        { skipDeprecatedApps: string; unlockTimeout: number },
        CreateBackupDAError,
        CreateBackupDAIntermediateValue
      >,
      {
        title: `${SECURE_CHANNEL_ICON} Install OS Update`,
        description:
          "Install one OS update step (as produced by Resolve OS update path) on the device",
        executeDeviceAction: ({ osUpdateJson, unlockTimeout }, inspect) => {
          const osUpdate = JSON.parse(osUpdateJson) as OsUpdate;
          const deviceAction = new InstallOsUpdateDeviceAction({
            input: {
              osUpdate,
              unlockTimeout,
            },
            inspect,
          });
          return dmk.executeDeviceAction({
            sessionId,
            deviceAction,
          });
        },
        initialValues: {
          osUpdateJson: JSON.stringify({
            osuFirmware: {
              id: 0,
              perso: "perso_11",
              hash: null,
              notes: null,
              firmware: "",
              firmwareKey: "",
              nextFinalFirmware: 0,
            },
            finalFirmware: {
              id: 0,
              perso: "perso_11",
              hash: null,
              name: "",
              version: "",
              bytes: null,
              firmware: null,
              firmwareKey: null,
              mcuVersions: [],
            },
            shouldFlashMcu: false,
          } satisfies OsUpdate),
          unlockTimeout: UNLOCK_TIMEOUT,
        },
        labelSelector: {
          osUpdateJson:
            "OS update (JSON: one entry of the Resolve OS update path output)",
        },
        validateValues: ({ osUpdateJson }) => {
          try {
            const parsed = JSON.parse(osUpdateJson) as Partial<OsUpdate>;
            return (
              parsed.osuFirmware !== undefined &&
              parsed.finalFirmware !== undefined
            );
          } catch {
            return false;
          }
        },
        deviceModelId,
      } satisfies DeviceActionProps<
        void,
        {
          osUpdateJson: string;
          unlockTimeout: number;
        },
        InstallOsUpdateDAError,
        InstallOsUpdateDAIntermediateValue
      >,
      {
        title: `${SECURE_CHANNEL_ICON} Flash MCU`,
        description:
          "Wait for the device to reach bootloader mode, then flash the MCU or bootloader matching the given final firmware, or the one the device reports in bootloader recovery mode",
        executeDeviceAction: (
          { bootloaderRecovery, finalFirmwareJson },
          inspect,
        ) => {
          const deviceAction = new FlashMcuDeviceAction({
            input: bootloaderRecovery
              ? { mode: "bootloaderRecovery" }
              : {
                  mode: "osUpdate",
                  finalFirmware: JSON.parse(finalFirmwareJson) as FinalFirmware,
                },
            inspect,
          });
          return dmk.executeDeviceAction({
            sessionId,
            deviceAction,
          });
        },
        initialValues: {
          bootloaderRecovery: false,
          finalFirmwareJson: JSON.stringify({
            id: 0,
            perso: "perso_11",
            hash: null,
            name: "",
            version: "",
            bytes: null,
            firmware: null,
            firmwareKey: null,
            mcuVersions: [],
          } satisfies FinalFirmware),
        },
        labelSelector: {
          bootloaderRecovery:
            "Bootloader recovery (resolve the MCU from the device, ignoring the final firmware below)",
          finalFirmwareJson:
            "Final firmware (JSON: the finalFirmware of a Resolve OS update path entry)",
        },
        validateValues: ({ bootloaderRecovery, finalFirmwareJson }) => {
          if (bootloaderRecovery) {
            return true;
          }
          try {
            const parsed = JSON.parse(
              finalFirmwareJson,
            ) as Partial<FinalFirmware>;
            return Array.isArray(parsed.mcuVersions);
          } catch {
            return false;
          }
        },
        deviceModelId,
      } satisfies DeviceActionProps<
        FlashMcuDAOutput,
        {
          bootloaderRecovery: boolean;
          finalFirmwareJson: string;
        },
        FlashMcuDAError,
        FlashMcuDAIntermediateValue
      >,
      {
        title: `${SECURE_CHANNEL_ICON} Restore Apps Storage`,
        description:
          "Restore per-app storage backups (as produced by Create Backup) onto the device",
        executeDeviceAction: (
          { backupAppsJson, isMasterConsentGranted, unlockTimeout },
          inspect,
        ) => {
          const backupApps = JSON.parse(backupAppsJson) as Array<{
            appName: string;
            data: `0x${string}` | undefined;
          }>;
          const deviceAction = new RestoreAppsStorageDeviceAction({
            input: {
              backupApps,
              isMasterConsentGranted,
              unlockTimeout,
            },
            inspect,
          });
          return dmk.executeDeviceAction({
            sessionId,
            deviceAction,
          });
        },
        initialValues: {
          backupAppsJson: JSON.stringify([
            { appName: "Ethereum", data: "0x00" },
          ]),
          isMasterConsentGranted: false,
          unlockTimeout: UNLOCK_TIMEOUT,
        },
        labelSelector: {
          backupAppsJson: "Backup apps (JSON array of {appName, data})",
        },
        validateValues: ({ backupAppsJson }) => {
          try {
            return Array.isArray(JSON.parse(backupAppsJson));
          } catch {
            return false;
          }
        },
        deviceModelId,
      } satisfies DeviceActionProps<
        RestoreAppsStorageDAOutput,
        {
          backupAppsJson: string;
          isMasterConsentGranted: boolean;
          unlockTimeout: number;
        },
        RestoreAppsStorageDAError,
        RestoreAppsStorageDAIntermediateValue
      >,
      {
        title: `${SECURE_CHANNEL_ICON} Restore Backup`,
        description:
          "Perform all the actions necessary to restore a full backup (as produced by Create Backup) onto the device after an OS update",
        executeDeviceAction: ({ backupJson, unlockTimeout }, inspect) => {
          const parsedBackup = JSON.parse(backupJson) as {
            languageId: number | undefined;
            installedApps: Array<{
              appName: string;
              data: `0x${string}` | undefined;
            }>;
            clsHexImage: `0x${string}` | undefined;
          };
          const deviceAction = new RestoreBackupDeviceAction({
            input: {
              backup: {
                languageId: parsedBackup.languageId,
                installedApps: parsedBackup.installedApps,
                clsHexImage: parsedBackup.clsHexImage,
                createdAt: new Date(),
              },
              unlockTimeout,
            },
            inspect,
          });
          return dmk.executeDeviceAction({
            sessionId,
            deviceAction,
          });
        },
        initialValues: {
          backupJson: JSON.stringify({
            languageId: 1,
            installedApps: [{ appName: "Ethereum", data: "0x00" }],
            clsHexImage: undefined,
          }),
          unlockTimeout: UNLOCK_TIMEOUT,
        },
        labelSelector: {
          backupJson: "Backup (JSON: {languageId, installedApps, clsHexImage})",
        },
        validateValues: ({ backupJson }) => {
          try {
            const parsed = JSON.parse(backupJson) as {
              installedApps?: unknown;
            };
            return Array.isArray(parsed.installedApps);
          } catch {
            return false;
          }
        },
        deviceModelId,
      } satisfies DeviceActionProps<
        RestoreBackupDAOutput,
        {
          backupJson: string;
          unlockTimeout: number;
        },
        RestoreBackupDAError,
        RestoreBackupDAIntermediateValue
      >,
      {
        title: `${SECURE_CHANNEL_ICON} Clean Device`,
        description:
          "Uninstall all installed apps, delete the installed language pack, and remove the custom lock screen to prepare the device for an OS update",
        executeDeviceAction: ({ unlockTimeout }, inspect) => {
          const deviceAction = new CleanDeviceDeviceAction({
            input: {
              unlockTimeout,
            },
            inspect,
          });
          return dmk.executeDeviceAction({
            sessionId,
            deviceAction,
          });
        },
        initialValues: {
          unlockTimeout: UNLOCK_TIMEOUT,
        },
        deviceModelId,
      } satisfies DeviceActionProps<
        CleanDeviceDAOutput,
        CleanDeviceDAInput,
        CleanDeviceDAError,
        CleanDeviceDAIntermediateValue
      >,
    ],
    [deviceModelId, dmk, sessionId],
  );

  return (
    <DeviceActionsList title="Device actions" deviceActions={deviceActions} />
  );
};
