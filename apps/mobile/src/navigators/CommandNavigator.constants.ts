export enum CommandsScreens {
  CommandTester = "COMMAND_TESTER_SCREEN",
  DeviceActionTester = "DEVICE_ACTION_TESTER_SCREEN",
  SendApdu = "SEND_APDU_SCREEN",
  ListenToAvailableDevices = "LISTEN_TO_AVAILABLE_DEVICES_SCREEN",
  DeviceScreen = "DEVICE_SCREEN_SCREEN",
  Signers = "SIGNERS_SCREEN",
}

export type CommandTabNavigatorParamList = {
  [CommandsScreens.CommandTester]: undefined;
  [CommandsScreens.DeviceActionTester]: undefined;
  [CommandsScreens.SendApdu]: undefined;
  [CommandsScreens.ListenToAvailableDevices]: undefined;
  [CommandsScreens.DeviceScreen]: undefined;
  [CommandsScreens.Signers]: undefined;
};
