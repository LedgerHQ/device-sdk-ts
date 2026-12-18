import React from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MainTabs } from "_navigators/RootNavigator.constants";
import { Box, TabBar, TabBarItem } from "@ledgerhq/lumen-ui-rnative";
import { LedgerDevices, Settings } from "@ledgerhq/lumen-ui-rnative/symbols";
import { type BottomTabBarProps } from "@react-navigation/bottom-tabs";

const TAB_ICONS: Record<
  string,
  React.ComponentProps<typeof TabBarItem>["icon"]
> = {
  [MainTabs.Devices]: LedgerDevices,
  [MainTabs.Settings]: Settings,
};

/** Lumen's tab bar for the bottom tabs, as in Ledger Wallet Mobile. */
export const MainTabBar: React.FC<BottomTabBarProps> = ({
  state,
  descriptors,
  navigation,
}) => {
  const { bottom } = useSafeAreaInsets();
  const activeRoute = state.routes[state.index];

  const onTabPress = (name: string) => {
    const route = state.routes.find(r => r.name === name);
    if (!route || route.key === activeRoute?.key) return;
    const event = navigation.emit({
      type: "tabPress",
      target: route.key,
      canPreventDefault: true,
    });
    if (!event.defaultPrevented) navigation.navigate(name);
  };

  return (
    <Box
      lx={{ paddingHorizontal: "s24", paddingTop: "s8" }}
      style={{ paddingBottom: bottom + 8 }}>
      <TabBar active={activeRoute?.name ?? ""} onTabPress={onTabPress}>
        {state.routes.map(route => {
          const { options } = descriptors[route.key]!;
          return (
            <TabBarItem
              key={route.key}
              value={route.name}
              label={options.title ?? route.name}
              icon={TAB_ICONS[route.name]}
              testID={options.tabBarButtonTestID}
            />
          );
        })}
      </TabBar>
    </Box>
  );
};
