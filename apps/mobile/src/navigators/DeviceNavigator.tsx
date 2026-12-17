import { CommandTesterScreen } from "_components/CommandTesterScreen";
import { DeviceActionTesterScreen } from "_components/DeviceActionTesterScreen";
import { DeviceScreenTabScreen } from "_components/DeviceScreenTabScreen";
import { SendApduScreen } from "_components/SendApduScreen";
import { useIsMockServerSession } from "_components/SessionDeviceScreen";
import { SignersScreen } from "_components/SignersScreen";
import { DeviceTabs } from "_navigators/RootNavigator.constants";
import { createMaterialTopTabNavigator } from "@react-navigation/material-top-tabs";

/** The tools for one device session: rendered inside its `SessionProvider`. */
export const DeviceNavigator = createMaterialTopTabNavigator({
  screens: {
    [DeviceTabs.DeviceActions]: {
      screen: DeviceActionTesterScreen,
      options: { tabBarLabel: "Device actions" },
    },
    [DeviceTabs.Signers]: {
      screen: SignersScreen,
      options: {
        tabBarLabel: "Signers",
        tabBarButtonTestID: "CTA_route-to-/signers",
      },
    },
    [DeviceTabs.Commands]: {
      screen: CommandTesterScreen,
      options: { tabBarLabel: "Commands" },
    },
    [DeviceTabs.SendApdu]: {
      screen: SendApduScreen,
      options: { tabBarLabel: "Send APDU" },
    },
    [DeviceTabs.DeviceScreen]: {
      screen: DeviceScreenTabScreen,
      // Only a mock server device has a screen to show here.
      if: useIsMockServerSession,
      options: { tabBarLabel: "Device screen" },
    },
  },
  screenOptions: ({ theme }) => ({
    tabBarScrollEnabled: true,
    tabBarItemStyle: { width: "auto", paddingHorizontal: 16 },
    tabBarStyle: { backgroundColor: theme.colors.background },
  }),
});
