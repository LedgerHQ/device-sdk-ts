import React from "react";
import { DevicesScreen } from "_components/DevicesScreen";
import { SettingsScreen } from "_components/SettingsScreen";
import { MainTabs } from "_navigators/RootNavigator.constants";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";

import { MainTabBar } from "./MainTabBar";

export const MainNavigator = createBottomTabNavigator({
  tabBar: props => <MainTabBar {...props} />,
  screens: {
    [MainTabs.Devices]: {
      screen: DevicesScreen,
      options: {
        title: "Devices",
        tabBarButtonTestID: "CTA_route-to-/devices",
      },
    },
    [MainTabs.Settings]: {
      screen: SettingsScreen,
      options: {
        title: "Settings",
        tabBarButtonTestID: "CTA_route-to-/settings",
      },
    },
  },
});
