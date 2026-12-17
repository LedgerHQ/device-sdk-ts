import React, {
  createContext,
  type PropsWithChildren,
  useContext,
  useEffect,
  useRef,
} from "react";
import { RuntimeErrorLogger } from "_services/runtimeErrors";
import {
  ConsoleLogger,
  type DeviceManagementKit,
  DeviceManagementKitBuilder,
} from "@ledgerhq/device-management-kit";
import {
  DevToolsDmkInspector,
  DevToolsLogger,
} from "@ledgerhq/device-management-kit-devtools-core";
import { RozeniteConnector } from "@ledgerhq/device-management-kit-devtools-rozenite";
import { mockserverTransportFactory } from "@ledgerhq/device-transport-kit-mockserver";
import { RNBleTransportFactory } from "@ledgerhq/device-transport-kit-react-native-ble";
import { RNHidTransportFactory } from "@ledgerhq/device-transport-kit-react-native-hid";

const DmkContext = createContext<DeviceManagementKit | null>(null);

/** The mock server session whose devices the DMK lists instead of real ones. */
export type DmkMockServer = { url: string; token: string };

/** Real devices over Bluetooth and USB, or the devices of a mock server session. */
function buildDefaultDmk(mockServer: DmkMockServer | undefined) {
  const connector = RozeniteConnector.getInstance();

  const builder = new DeviceManagementKitBuilder();
  if (mockServer) {
    builder.addTransport(
      mockserverTransportFactory(mockServer.url, mockServer.token),
    );
  } else {
    builder
      .addTransport(RNBleTransportFactory)
      .addTransport(RNHidTransportFactory);
  }
  const dmk = builder
    .addLogger(new ConsoleLogger())
    .addLogger(new DevToolsLogger(connector))
    .addLogger(new RuntimeErrorLogger())
    .build();

  // Create inspector after DMK is built
  const inspector = new DevToolsDmkInspector(connector, dmk);

  return { dmk, inspector };
}

/**
 * Builds a DMK for each mock server session, and closes the one it replaces.
 * The children stay mounted, so the screen the user is on stays open.
 */
export const DmkProvider: React.FC<
  PropsWithChildren<{ mockServer?: DmkMockServer }>
> = ({ mockServer, children }) => {
  const key = mockServer ? `${mockServer.url}#${mockServer.token}` : "none";
  const state = useRef<{
    key: string;
    built: ReturnType<typeof buildDefaultDmk>;
  }>();
  if (state.current?.key !== key) {
    state.current = { key, built: buildDefaultDmk(mockServer) };
  }
  const { dmk, inspector } = state.current.built;

  useEffect(
    () => () => {
      inspector.destroy();
      void dmk.close();
    },
    [dmk, inspector],
  );

  return <DmkContext.Provider value={dmk}>{children}</DmkContext.Provider>;
};

export const useDmk = (): DeviceManagementKit => {
  const dmk = useContext(DmkContext);
  if (dmk === null) {
    throw new Error("useDmk must be used within a DmkContext.Provider");
  }
  return dmk;
};
