import React, { createContext, useContext } from "react";
import { type Connector } from "@ledgerhq/device-management-kit-devtools-core";
import { useRozeniteConnector } from "@ledgerhq/device-management-kit-devtools-rozenite";

const DevToolsConnectorContext = createContext<Connector | null>(null);

const RozeniteConnectorProvider: React.FC<React.PropsWithChildren> = ({
  children,
}) => {
  const connector = useRozeniteConnector();
  return (
    <DevToolsConnectorContext.Provider value={connector}>
      {children}
    </DevToolsConnectorContext.Provider>
  );
};

// Rozenite talks to React Native DevTools, which only debug builds have: in a
// release build, setting up its client throws.
export const DevToolsConnectorProvider: React.FC<React.PropsWithChildren> = ({
  children,
}) =>
  __DEV__ ? (
    <RozeniteConnectorProvider>{children}</RozeniteConnectorProvider>
  ) : (
    <DevToolsConnectorContext.Provider value={null}>
      {children}
    </DevToolsConnectorContext.Provider>
  );

export const useDevToolsConnector = (): Connector | null => {
  const connector = useContext(DevToolsConnectorContext);
  return connector;
};
