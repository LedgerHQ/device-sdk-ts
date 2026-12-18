import React from "react";
import { useColorScheme } from "react-native";
import { useMockServer } from "_providers/mockServerProvider";
import { useSession } from "_providers/sessionProvider";
import { MockServerDevice } from "@ledgerhq/device-mockserver-react-native";
import { mockserverIdentifier } from "@ledgerhq/device-transport-kit-mockserver";

/** Whether the session's device is a mock server one, with a screen to show. */
export const useIsMockServerSession = () =>
  useSession().device.transport === mockserverIdentifier;

/**
 * The live screen of the session's device, when the mock server serves it.
 * Nothing otherwise: a physical device has its own screen.
 */
export const SessionDeviceScreen: React.FC = () => {
  const { device } = useSession();
  const { session } = useMockServer();
  const colorScheme = useColorScheme() === "dark" ? "dark" : "light";

  if (device.transport !== mockserverIdentifier || session.status !== "ready") {
    return null;
  }

  return (
    <MockServerDevice
      url={session.url}
      token={session.token}
      deviceId={device.id}
      colorScheme={colorScheme}
    />
  );
};
