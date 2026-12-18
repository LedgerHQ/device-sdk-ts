import React, {
  createContext,
  type PropsWithChildren,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useDmk } from "_providers/dmkProvider";
import {
  type ConnectedDevice,
  type DeviceSessionId,
  type DeviceStatus,
} from "@ledgerhq/device-management-kit";
import { distinctUntilChanged, map, type Subscription } from "rxjs";

type DeviceSessionsContextType = {
  connectedDevices: ConnectedDevice[];
  statusBySessionId: Partial<Record<DeviceSessionId, DeviceStatus>>;
};

const DeviceSessionsContext = createContext<DeviceSessionsContextType | null>(
  null,
);

/**
 * The only listener of the DMK's sessions: the connected devices, and the
 * status of each. Screens read them here, so each session has one listener.
 * A status updates only when it changes, not on each poll of the device.
 */
export const DeviceSessionsProvider: React.FC<PropsWithChildren> = ({
  children,
}) => {
  const dmk = useDmk();
  const [connectedDevices, setConnectedDevices] = useState(() =>
    dmk.listConnectedDevices(),
  );
  const [statusBySessionId, setStatusBySessionId] = useState<
    DeviceSessionsContextType["statusBySessionId"]
  >({});

  useEffect(() => {
    const statusSubscriptions = new Map<DeviceSessionId, Subscription>();

    const listenToStatus = (sessionId: DeviceSessionId) =>
      dmk
        .getDeviceSessionState({ sessionId })
        .pipe(
          map(({ deviceStatus }) => deviceStatus),
          distinctUntilChanged(),
        )
        .subscribe({
          next: status =>
            setStatusBySessionId(current => ({
              ...current,
              [sessionId]: status,
            })),
          // The session closed: the list of devices drops it.
          error: () => undefined,
        });

    const devicesSubscription = dmk
      .listenToConnectedDevices()
      .subscribe(devices => {
        setConnectedDevices(devices);
        const sessionIds = new Set(devices.map(({ sessionId }) => sessionId));
        for (const [sessionId, subscription] of statusSubscriptions) {
          if (!sessionIds.has(sessionId)) {
            subscription.unsubscribe();
            statusSubscriptions.delete(sessionId);
          }
        }
        for (const sessionId of sessionIds) {
          if (!statusSubscriptions.has(sessionId)) {
            statusSubscriptions.set(sessionId, listenToStatus(sessionId));
          }
        }
        setStatusBySessionId(current =>
          Object.fromEntries(
            Object.entries(current).filter(([sessionId]) =>
              sessionIds.has(sessionId),
            ),
          ),
        );
      });

    return () => {
      devicesSubscription.unsubscribe();
      statusSubscriptions.forEach(subscription => subscription.unsubscribe());
    };
  }, [dmk]);

  const value = useMemo(
    () => ({ connectedDevices, statusBySessionId }),
    [connectedDevices, statusBySessionId],
  );

  return (
    <DeviceSessionsContext.Provider value={value}>
      {children}
    </DeviceSessionsContext.Provider>
  );
};

const useDeviceSessions = (): DeviceSessionsContextType => {
  const context = useContext(DeviceSessionsContext);
  if (context === null) {
    throw new Error(
      "useDeviceSessions must be used within a DeviceSessionsProvider",
    );
  }
  return context;
};

/** The devices with an open session. */
export const useConnectedDevices = (): ConnectedDevice[] =>
  useDeviceSessions().connectedDevices;

/** The device of a session, until the session closes. */
export const useConnectedDevice = (
  sessionId: DeviceSessionId,
): ConnectedDevice | undefined =>
  useConnectedDevices().find(device => device.sessionId === sessionId);

/** The status of a session's device, once the session has one. */
export const useDeviceStatus = (
  sessionId: DeviceSessionId,
): DeviceStatus | undefined => useDeviceSessions().statusBySessionId[sessionId];
