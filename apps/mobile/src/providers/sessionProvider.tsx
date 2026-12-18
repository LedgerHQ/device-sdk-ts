import React, {
  createContext,
  type PropsWithChildren,
  useContext,
} from "react";
import {
  type ConnectedDevice,
  type DeviceSessionId,
} from "@ledgerhq/device-management-kit";

type SessionContextType = {
  sessionId: DeviceSessionId;
  device: ConnectedDevice;
};

const SessionContext = createContext<SessionContextType | null>(null);

/** The session that a device screen and its tabs work with. */
export const SessionProvider: React.FC<
  PropsWithChildren<{ device: ConnectedDevice }>
> = ({ device, children }) => (
  <SessionContext.Provider value={{ sessionId: device.sessionId, device }}>
    {children}
  </SessionContext.Provider>
);

export const useSession = (): SessionContextType => {
  const session = useContext(SessionContext);
  if (session === null) {
    throw new Error("useSession must be used within a SessionProvider");
  }
  return session;
};
