import React from "react";
import { Platform } from "react-native";
import { DeviceHeaderTitle } from "_components/DeviceHeaderTitle";
import { DeviceScreen } from "_components/DeviceScreen";
import {
  type DeviceScreenParams,
  RootScreens,
} from "_navigators/RootNavigator.constants.ts";
import { DevToolsTestScreen } from "_screens/DevToolsTestScreen";
import { createStaticNavigation } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { MainNavigator } from "./MainNavigator";

/**
 * The bottom tabs, with the device screens and the developer tools opened over
 * them, so a device screen has its own tabs and no bottom bar.
 */
const RootNavigationStack = createNativeStackNavigator({
  screens: {
    [RootScreens.Main]: {
      screen: MainNavigator,
      options: { headerShown: false },
    },
    [RootScreens.Device]: {
      screen: DeviceScreen,
      options: ({ route }) => {
        const title = () => (
          <DeviceHeaderTitle
            sessionId={(route.params as DeviceScreenParams).sessionId}
          />
        );
        // iOS always centers the header title: the title goes on the left,
        // next to the back button.
        return Platform.OS === "ios"
          ? { headerLeft: title, headerBackVisible: true, headerTitle: "" }
          : { headerTitle: title };
      },
    },
    [RootScreens.DevToolsTest]: {
      screen: DevToolsTestScreen,
      options: { title: "DevTools test" },
    },
  },
  screenOptions: {
    // On iOS, the back button would show the tabs' route name.
    headerBackButtonDisplayMode: "minimal",
  },
});

export const RootNavigator = createStaticNavigation(RootNavigationStack);
