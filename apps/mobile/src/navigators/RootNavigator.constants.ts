import { type DeviceSessionId } from "@ledgerhq/device-management-kit";
import { type NavigatorScreenParams } from "@react-navigation/native";

export enum RootScreens {
  Main = "MAIN_TABS",
  Device = "DEVICE_SCREEN",
  DevToolsTest = "DEVTOOLS_TEST",
}

export enum MainTabs {
  Devices = "DEVICES_SCREEN",
  Settings = "SETTINGS_SCREEN",
}

export enum DeviceTabs {
  DeviceActions = "DEVICE_ACTIONS_SCREEN",
  Signers = "SIGNERS_SCREEN",
  Commands = "COMMANDS_SCREEN",
  SendApdu = "SEND_APDU_SCREEN",
  DeviceScreen = "DEVICE_SCREEN_SCREEN",
}

export type MainTabParamList = {
  [MainTabs.Devices]: undefined;
  [MainTabs.Settings]: undefined;
};

/** The device screen works with the session it opens with, until it closes. */
export type DeviceScreenParams = { sessionId: DeviceSessionId };

export type RootStackParamList = {
  [RootScreens.Main]: NavigatorScreenParams<MainTabParamList> | undefined;
  [RootScreens.Device]: DeviceScreenParams;
  [RootScreens.DevToolsTest]: undefined;
};

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace ReactNavigation {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface RootParamList extends RootStackParamList {}
  }
}
