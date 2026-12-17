import React from "react";
import { DevicesScreen } from "_components/DevicesScreen";
import { SettingsScreen } from "_components/SettingsScreen";
import { MainTabs } from "_navigators/RootNavigator.constants";
import { LedgerDevices, Settings } from "@ledgerhq/lumen-ui-rnative/symbols";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";

export const MainNavigator = createBottomTabNavigator({
  screens: {
    [MainTabs.Devices]: {
      screen: DevicesScreen,
      options: {
        title: "Devices",
        tabBarButtonTestID: "CTA_route-to-/devices",
        tabBarIcon: ({ focused }) => (
          <LedgerDevices color={focused ? "base" : "muted"} />
        ),
      },
    },
    [MainTabs.Settings]: {
      screen: SettingsScreen,
      options: {
        title: "Settings",
        tabBarButtonTestID: "CTA_route-to-/settings",
        tabBarIcon: ({ focused }) => (
          <Settings color={focused ? "base" : "muted"} />
        ),
      },
    },
  },
});
