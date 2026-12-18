import React, { useEffect } from "react";
import { DeviceNavigator } from "_navigators/DeviceNavigator";
import { type DeviceScreenParams } from "_navigators/RootNavigator.constants";
import { useConnectedDevice } from "_providers/deviceSessionsProvider";
import { SessionProvider } from "_providers/sessionProvider";
import {
  createComponentForStaticNavigation,
  type StaticScreenProps,
  useNavigation,
} from "@react-navigation/native";

const DeviceTabs = createComponentForStaticNavigation(
  DeviceNavigator,
  "DeviceTabs",
);

/**
 * The tools for the session the screen opens with. When that session closes,
 * the screen goes back to the devices: it never moves to another session.
 */
export const DeviceScreen: React.FC<StaticScreenProps<DeviceScreenParams>> = ({
  route,
}) => {
  const { sessionId } = route.params;
  const device = useConnectedDevice(sessionId);
  const navigation = useNavigation();

  useEffect(() => {
    if (!device && navigation.canGoBack()) navigation.goBack();
  }, [device, navigation]);

  if (!device) return null;

  return (
    <SessionProvider device={device}>
      <DeviceTabs />
    </SessionProvider>
  );
};
