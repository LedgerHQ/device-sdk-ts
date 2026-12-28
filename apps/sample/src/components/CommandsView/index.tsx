import React, { useMemo } from "react";
import {
  BatteryStatusType,
  CloseAppCommand,
  DeleteLanguagePackCommand,
  type DeleteLanguagePackCommandArgs,
  type DeleteLanguagePackErrorCodes,
  GetAppAndVersionCommand,
  type GetAppAndVersionResponse,
  type GetBatteryStatusArgs,
  GetBatteryStatusCommand,
  type GetBatteryStatusResponse,
  GetDeviceNameCommand,
  type GetDeviceNameResponse,
  GetOsVersionCommand,
  type GetOsVersionResponse,
  type ListAppsArgs,
  ListAppsCommand,
  type ListAppsErrorCodes,
  type ListAppsResponse,
  ListLanguagePackCommand,
  type ListLanguagePackCommandArgs,
  type ListLanguagePackErrorCodes,
  type ListLanguagePackResponse,
  type OpenAppArgs,
  OpenAppCommand,
  type OpenAppErrorCodes,
  type SetDeviceNameArgs,
  SetDeviceNameCommand,
} from "@ledgerhq/device-management-kit";
import {
  BackupAppStorageCommand,
  type BackupAppStorageCommandErrorCodes,
  type BackupAppStorageCommandResponse,
  CommitRestoreAppStorageCommand,
  type CommitRestoreAppStorageCommandErrorCodes,
  GetAppStorageInfoCommand,
  type GetAppStorageInfoCommandArgs,
  type GetAppStorageInfoCommandErrorCodes,
  type GetAppStorageInfoCommandResponse,
  InitRestoreAppStorageCommand,
  type InitRestoreAppStorageCommandArgs,
  type InitRestoreAppStorageCommandErrorCodes,
  RequestMasterConsentCommand,
  type RequestMasterConsentCommandArgs,
  type RequestMasterConsentCommandErrorCodes,
  RestoreAppStorageCommand,
  type RestoreAppStorageCommandErrorCodes,
} from "@ledgerhq/dmk-ledger-wallet";
import { Grid } from "@ledgerhq/react-ui";

import {
  hexStringToUint8Array,
  isValidHexString,
} from "@/components/ApduView/hexUtils";
import { getValueSelectorFromEnum } from "@/components/Form";
import { PageWithHeader } from "@/components/PageWithHeader";
import { useDmk } from "@/providers/DeviceManagementKitProvider";

import { Command, type CommandProps } from "./Command";

export const CommandsView: React.FC<{ sessionId: string }> = ({
  sessionId: selectedSessionId,
}) => {
  const dmk = useDmk();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const commands: CommandProps<any, any, any>[] = useMemo(
    () => [
      {
        title: "List Apps",
        description: "List all apps on the device",
        sendCommand: ({ isContinue }) => {
          const command = new ListAppsCommand({ isContinue });
          return dmk.sendCommand({
            sessionId: selectedSessionId,
            command,
          });
        },
        initialValues: { isContinue: false },
      } satisfies CommandProps<
        ListAppsArgs,
        ListAppsResponse,
        ListAppsErrorCodes
      >,
      {
        title: "Open app",
        description: "Launch an app on the device",
        sendCommand: ({ appName }) => {
          const command = new OpenAppCommand({ appName });
          return dmk.sendCommand({
            sessionId: selectedSessionId,
            command,
          });
        },
        initialValues: { appName: "" },
      } satisfies CommandProps<OpenAppArgs, void, OpenAppErrorCodes>,
      // Close app command
      {
        title: "Close app",
        description: "Close the currently open app",
        sendCommand: () => {
          const command = new CloseAppCommand();
          return dmk.sendCommand({
            sessionId: selectedSessionId,
            command,
          });
        },
        initialValues: undefined,
      } satisfies CommandProps<void, void>,
      {
        title: "Get app and version",
        description: "Get the currently open app and its version",
        sendCommand: () => {
          const command = new GetAppAndVersionCommand();
          return dmk.sendCommand({
            sessionId: selectedSessionId,
            command,
          });
        },
        initialValues: undefined,
      } satisfies CommandProps<void, GetAppAndVersionResponse>,
      {
        title: "Get OS version",
        description: "Get the OS version of the device",
        sendCommand: () => {
          const command = new GetOsVersionCommand();
          return dmk.sendCommand({
            sessionId: selectedSessionId,
            command,
          });
        },
        initialValues: undefined,
      } satisfies CommandProps<void, GetOsVersionResponse>,
      {
        title: "Get battery status",
        description: "Get the battery status of the device",
        sendCommand: ({ statusType }) => {
          const command = new GetBatteryStatusCommand({ statusType });
          return dmk.sendCommand({
            sessionId: selectedSessionId,
            command,
          });
        },
        valueSelector: {
          statusType: getValueSelectorFromEnum(BatteryStatusType),
        },
        initialValues: {
          statusType: BatteryStatusType.BATTERY_CURRENT,
        },
      } satisfies CommandProps<GetBatteryStatusArgs, GetBatteryStatusResponse>,
      {
        title: "Get device name",
        description: "Get the name of the device",
        sendCommand: () => {
          const command = new GetDeviceNameCommand();
          return dmk.sendCommand({
            sessionId: selectedSessionId,
            command,
          });
        },
        initialValues: undefined,
      } satisfies CommandProps<void, GetDeviceNameResponse>,
      {
        title: "Set device name",
        description: "Set the name of the device (requires confirmation)",
        sendCommand: ({ name }) => {
          const command = new SetDeviceNameCommand({ name });
          return dmk.sendCommand({
            sessionId: selectedSessionId,
            command,
          });
        },
        initialValues: { name: "" },
      } satisfies CommandProps<SetDeviceNameArgs, void>,
      {
        title: "Get app storage info",
        description: "Get the app storage info of the device",
        sendCommand: ({ appName }) => {
          const command = new GetAppStorageInfoCommand({ appName });
          return dmk.sendCommand({
            sessionId: selectedSessionId,
            command,
          });
        },
        initialValues: { appName: "" },
      } satisfies CommandProps<
        GetAppStorageInfoCommandArgs,
        GetAppStorageInfoCommandResponse,
        GetAppStorageInfoCommandErrorCodes
      >,
      {
        title: "Backup app storage",
        description: "Backup the app storage of the device",
        sendCommand: () => {
          const command = new BackupAppStorageCommand();
          return dmk.sendCommand({
            sessionId: selectedSessionId,
            command,
          });
        },
        initialValues: undefined,
      } satisfies CommandProps<
        void,
        BackupAppStorageCommandResponse,
        BackupAppStorageCommandErrorCodes
      >,
      {
        title: "Request master consent",
        description: "Request master consent for the device",
        sendCommand: ({
          languagePackConsentEnabled,
          lockScreenPictureConsentEnabled,
          appNumber,
          appStorageNumber,
        }) => {
          const command = new RequestMasterConsentCommand({
            languagePackConsentEnabled,
            lockScreenPictureConsentEnabled,
            appNumber,
            appStorageNumber,
          });
          return dmk.sendCommand({
            sessionId: selectedSessionId,
            command,
          });
        },
        initialValues: {
          languagePackConsentEnabled: true,
          lockScreenPictureConsentEnabled: true,
          appNumber: 1,
          appStorageNumber: 1,
        },
      } satisfies CommandProps<
        RequestMasterConsentCommandArgs,
        void,
        RequestMasterConsentCommandErrorCodes
      >,
      {
        title: "Init restore app storage",
        description:
          "Initialize the restore of a previously backed up app storage",
        sendCommand: ({ appName, appStorageDataLength }) => {
          const command = new InitRestoreAppStorageCommand({
            appName,
            appStorageDataLength,
          });
          return dmk.sendCommand({
            sessionId: selectedSessionId,
            command,
          });
        },
        initialValues: { appName: "", appStorageDataLength: 0 },
      } satisfies CommandProps<
        InitRestoreAppStorageCommandArgs,
        void,
        InitRestoreAppStorageCommandErrorCodes
      >,
      {
        title: "Restore app storage",
        description: "Restore a previously backed up app storage",
        sendCommand: ({ chunkDataHex }) => {
          if (!isValidHexString(chunkDataHex)) {
            return Promise.reject({
              message:
                "chunkDataHex must be a valid hex string (even length, hex characters only).",
            });
          }
          const command = new RestoreAppStorageCommand({
            chunkData: hexStringToUint8Array(chunkDataHex),
          });
          return dmk.sendCommand({
            sessionId: selectedSessionId,
            command,
          });
        },
        initialValues: { chunkDataHex: "" },
      } satisfies CommandProps<
        { chunkDataHex: string },
        void,
        RestoreAppStorageCommandErrorCodes
      >,
      {
        title: "Commit restore app storage",
        description: "Commit the restore of a previously backed up app storage",
        sendCommand: () => {
          const command = new CommitRestoreAppStorageCommand();
          return dmk.sendCommand({
            sessionId: selectedSessionId,
            command,
          });
        },
        initialValues: undefined,
      } satisfies CommandProps<
        void,
        void,
        CommitRestoreAppStorageCommandErrorCodes
      >,
      {
        title: "List language packs",
        description:
          "List installed language packages (first chunk or continue)",
        sendCommand: ({ firstChunk }) => {
          const command = new ListLanguagePackCommand({ firstChunk });
          return dmk.sendCommand({
            sessionId: selectedSessionId,
            command,
          });
        },
        initialValues: { firstChunk: true },
      } satisfies CommandProps<
        ListLanguagePackCommandArgs,
        ListLanguagePackResponse,
        ListLanguagePackErrorCodes
      >,
      {
        title: "Delete language pack",
        description:
          "Delete an installed language pack by id (use 255 / 0xFF to remove all)",
        sendCommand: ({ languagePackageId }) => {
          const command = new DeleteLanguagePackCommand({ languagePackageId });
          return dmk.sendCommand({
            sessionId: selectedSessionId,
            command,
          });
        },
        initialValues: { languagePackageId: 1 },
      } satisfies CommandProps<
        DeleteLanguagePackCommandArgs,
        void,
        DeleteLanguagePackErrorCodes
      >,
    ],
    [selectedSessionId, dmk],
  );

  return (
    <PageWithHeader title="Commands">
      <Grid columns={1} style={{ rowGap: 6, overflowY: "scroll" }}>
        {commands.map((command) => (
          <Command
            key={`${command.title}_${command.description}`} // if this is not unique we have another problem
            {...command}
          />
        ))}
      </Grid>
    </PageWithHeader>
  );
};
