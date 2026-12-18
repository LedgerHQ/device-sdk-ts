import React from "react";
import { type CommandProps } from "_common/types.ts";
import {
  BatteryStatusType,
  CloseAppCommand,
  type DeviceManagementKit,
  GetAppAndVersionCommand,
  type GetAppAndVersionResponse,
  type GetBatteryStatusArgs,
  GetBatteryStatusCommand,
  type GetBatteryStatusResponse,
  GetOsVersionCommand,
  type GetOsVersionResponse,
  type ListAppsArgs,
  ListAppsCommand,
  type ListAppsErrorCodes,
  type ListAppsResponse,
  type OpenAppArgs,
  OpenAppCommand,
  type OpenAppErrorCodes,
} from "@ledgerhq/device-management-kit";
import {
  ListItem,
  ListItemContent,
  ListItemTitle,
  ListItemTrailing,
  SelectList,
  SelectListContent,
  SelectListItem,
  SelectListItemContent,
  SelectListItemText,
  Switch,
  TextInput,
} from "@ledgerhq/lumen-ui-rnative";

/** The list values are strings: the enum's numbers, as text. */
const BATTERY_STATUS_TYPES = [
  { type: BatteryStatusType.BATTERY_CURRENT, label: "Current" },
  { type: BatteryStatusType.BATTERY_FLAGS, label: "Flags" },
  { type: BatteryStatusType.BATTERY_PERCENTAGE, label: "Percentage" },
  { type: BatteryStatusType.BATTERY_TEMPERATURE, label: "Temperature" },
  { type: BatteryStatusType.BATTERY_VOLTAGE, label: "Voltage" },
].map(({ type, label }) => ({ value: String(type), label }));

export const getCommands = (
  dmk: DeviceManagementKit,
  selectedSessionId: string,
) => [
  {
    id: "list_apps",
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
    FormComponent: ({ setValue, values }) => (
      <ListItem>
        <ListItemContent>
          <ListItemTitle>Continue</ListItemTitle>
        </ListItemContent>
        <ListItemTrailing>
          <Switch
            checked={values.isContinue}
            onCheckedChange={isContinue => setValue("isContinue", isContinue)}
          />
        </ListItemTrailing>
      </ListItem>
    ),
  } satisfies CommandProps<ListAppsArgs, ListAppsResponse, ListAppsErrorCodes>,
  {
    id: "open_app",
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
    FormComponent: ({ values, setValue }) => (
      <TextInput
        label="App name"
        value={values.appName}
        onChangeText={appName => setValue("appName", appName)}
        autoCapitalize="none"
        autoCorrect={false}
      />
    ),
  } satisfies CommandProps<OpenAppArgs, void, OpenAppErrorCodes>,
  {
    id: "close_app",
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
    FormComponent: () => null,
  } satisfies CommandProps<void, void>,
  {
    id: "get_app_and_version",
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
    FormComponent: () => null,
  } satisfies CommandProps<void, GetAppAndVersionResponse>,
  {
    id: "get_os_version",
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
    FormComponent: () => null,
  } satisfies CommandProps<void, GetOsVersionResponse>,
  {
    id: "get_battery_status",
    title: "Get battery status",
    description: "Get the battery status of the device",
    sendCommand: ({ statusType }) => {
      const command = new GetBatteryStatusCommand({ statusType });
      return dmk.sendCommand({
        sessionId: selectedSessionId,
        command,
      });
    },
    initialValues: {
      statusType: BatteryStatusType.BATTERY_CURRENT,
    },
    FormComponent: ({ values, setValue }) => (
      <SelectList
        items={BATTERY_STATUS_TYPES}
        value={String(values.statusType)}
        onValueChange={value => {
          if (value !== null) {
            setValue("statusType", Number(value) as BatteryStatusType);
          }
        }}>
        <SelectListContent
          renderItem={item => (
            <SelectListItem value={item.value}>
              <SelectListItemContent>
                <SelectListItemText>{item.label}</SelectListItemText>
              </SelectListItemContent>
            </SelectListItem>
          )}
        />
      </SelectList>
    ),
  } satisfies CommandProps<GetBatteryStatusArgs, GetBatteryStatusResponse>,
];
