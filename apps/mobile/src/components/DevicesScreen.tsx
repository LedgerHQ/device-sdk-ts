import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { ScrollView } from "react-native";
import { RootScreens } from "_navigators/RootNavigator.constants.ts";
import { useConnectedDevices } from "_providers/deviceSessionsProvider";
import {
  type DmkTransportOption,
  MOCK_SERVER_TRANSPORTS,
  REAL_DEVICE_TRANSPORTS,
  useDmk,
} from "_providers/dmkProvider.tsx";
import { useMockServer } from "_providers/mockServerProvider";
import { useSettings } from "_providers/settingsProvider";
import {
  type DeviceSessionId,
  type DiscoveredDevice,
  type TransportIdentifier,
} from "@ledgerhq/device-management-kit";
import {
  Banner,
  Button,
  Pressable,
  Spinner,
  Subheader,
  SubheaderCount,
  SubheaderRow,
  SubheaderTitle,
  Text,
  useBottomSheetRef,
} from "@ledgerhq/lumen-ui-rnative";
import { ChevronDown } from "@ledgerhq/lumen-ui-rnative/symbols";
import { useIsFocused, useNavigation } from "@react-navigation/native";
import { type Subscription } from "rxjs";

import { ConnectedDeviceItem } from "./ConnectedDeviceItem";
import { DiscoveredDeviceItem } from "./DiscoveredDeviceItem";
import { ListenTransportDrawer } from "./ListenTransportDrawer";

const ErrorMessage: React.FC<{
  title: string;
  error: unknown;
  onDismiss: () => void;
}> = ({ title, error, onDismiss }) => (
  <Banner
    appearance="error"
    title={title}
    description={JSON.stringify(error, null, 2)}
    onClose={onDismiss}
    closeAriaLabel="Dismiss"
  />
);

/** Which devices the listening finds, from the transports it uses. */
const transportsDescription = (
  options: DmkTransportOption[],
  listenTransport: TransportIdentifier | undefined,
) => {
  const selected = options.find(
    ({ transport }) => transport === listenTransport,
  );
  return selected
    ? `${selected.label} devices only`
    : `${options.map(({ label }) => label).join(" and ")} devices`;
};

/**
 * Lists the connected devices, and listens to the available devices to connect
 * more. Both work at the same time: a connection does not stop the listening.
 */
export const DevicesScreen: React.FC = () => {
  const dmk = useDmk();
  const connectedDevices = useConnectedDevices();
  const [availableDevices, setAvailableDevices] = useState<DiscoveredDevice[]>(
    [],
  );
  const [listenError, setListenError] = useState<unknown>(null);
  const [connectionError, setConnectionError] = useState<unknown>(null);
  const [isListening, setIsListening] = useState(false);
  const [connectingId, setConnectingId] = useState<string>();
  const { session: mockServerSession } = useMockServer();
  const usesRealDevices = mockServerSession.status === "off";
  // A mock server session that is not ready leaves the DMK on the old devices.
  const canListen = usesRealDevices || mockServerSession.status === "ready";
  const { isPolling } = useSettings();
  const { navigate } = useNavigation();

  const transportOptions = usesRealDevices
    ? REAL_DEVICE_TRANSPORTS
    : MOCK_SERVER_TRANSPORTS;
  const [selectedTransport, setSelectedTransport] =
    useState<TransportIdentifier>();
  // A transport of the other mode means all of them.
  const listenTransport = useMemo(
    () =>
      transportOptions.some(({ transport }) => transport === selectedTransport)
        ? selectedTransport
        : undefined,
    [transportOptions, selectedTransport],
  );
  const transportSheetRef = useBottomSheetRef();
  // Shown until the next listening, to tell a completion from a manual stop.
  const [hasListeningCompleted, setHasListeningCompleted] = useState(false);

  /**
   * The last `stopDiscovering`. The DMK stops one transport after the other,
   * so a listening that started before it ends could have its scan stopped.
   */
  const pendingStop = useRef<Promise<void>>(Promise.resolve());

  const isFocused = useIsFocused();

  // Pauses while another screen is open, and resumes when this one is back.
  useEffect(() => {
    if (!isListening || !isFocused || !canListen) return;

    let isCancelled = false;
    let subscription: Subscription | undefined;
    void pendingStop.current.then(() => {
      if (isCancelled) return;
      subscription = dmk
        .listenToAvailableDevices({ transport: listenTransport })
        .subscribe({
          next: setAvailableDevices,
          error: err => {
            console.error("[dmk.listenToAvailableDevices] error", err);
            setIsListening(false);
            setListenError(err);
          },
          complete: () => {
            console.log("[dmk.listenToAvailableDevices] complete");
            setIsListening(false);
            setHasListeningCompleted(true);
          },
        });
    });

    return () => {
      isCancelled = true;
      subscription?.unsubscribe();
      pendingStop.current = pendingStop.current
        .then(() => dmk.stopDiscovering())
        .catch((error: unknown) =>
          console.error("[dmk.stopDiscovering] error", error),
        );
      setAvailableDevices([]);
    };
  }, [dmk, isListening, isFocused, canListen, listenTransport]);

  const setListening = (listening: boolean) => {
    if (listening) {
      setListenError(null);
      setConnectionError(null);
      setHasListeningCompleted(false);
    }
    setIsListening(listening);
  };

  const openDevice = useCallback(
    (sessionId: DeviceSessionId) => navigate(RootScreens.Device, { sessionId }),
    [navigate],
  );

  const onConnect = useCallback(
    async (device: DiscoveredDevice) => {
      setConnectionError(null);
      setConnectingId(device.id);
      try {
        const sessionId = await dmk.connect({
          device,
          sessionRefresherOptions: { isRefresherDisabled: !isPolling },
        });
        openDevice(sessionId);
      } catch (error) {
        setConnectionError(error);
        console.error(error);
      } finally {
        setConnectingId(undefined);
      }
    },
    [dmk, isPolling, openDevice],
  );

  const onAvailableDevicePress = (device: DiscoveredDevice) => {
    const connected = connectedDevices.find(({ id }) => id === device.id);
    if (connected) openDevice(connected.sessionId);
    else if (connectingId === undefined) void onConnect(device);
  };

  return (
    <>
      <ScrollView contentContainerStyle={{ padding: 16, rowGap: 8 }}>
        <Subheader>
          <SubheaderRow>
            <SubheaderTitle>Connected</SubheaderTitle>
            <SubheaderCount value={connectedDevices.length} />
          </SubheaderRow>
        </Subheader>
        {connectedDevices.length === 0 ? (
          <Text typography="body2" lx={{ color: "muted" }}>
            No connected device.
          </Text>
        ) : (
          connectedDevices.map(device => (
            <ConnectedDeviceItem
              key={device.sessionId}
              device={device}
              onPress={() => openDevice(device.sessionId)}
            />
          ))
        )}

        <Subheader lx={{ marginTop: "s24" }}>
          <SubheaderTitle>Available</SubheaderTitle>
        </Subheader>
        {canListen && (
          <Pressable
            testID="CTA_listen-transport"
            accessibilityRole="button"
            accessibilityLabel="Choose the transports to listen on"
            onPress={() => transportSheetRef.current?.present()}
            lx={{
              alignSelf: "flex-start",
              flexDirection: "row",
              alignItems: "center",
              columnGap: "s8",
              borderWidth: "s1",
              borderColor: "muted",
              borderRadius: "full",
              paddingHorizontal: "s16",
              paddingVertical: "s8",
            }}>
            <Text typography="body3" lx={{ color: "base" }}>
              {transportsDescription(transportOptions, listenTransport)}
            </Text>
            <ChevronDown size={16} color="muted" />
          </Pressable>
        )}
        {!canListen ? (
          <Button testID="CTA_listen" appearance="gray" isFull disabled>
            {mockServerSession.status === "error"
              ? `Mock server unavailable: ${mockServerSession.error}`
              : "Connecting to the mock server…"}
          </Button>
        ) : isListening ? (
          <Button
            testID="CTA_listen"
            appearance="gray"
            isFull
            icon={Spinner}
            onPress={() => setListening(false)}>
            Stop listening
          </Button>
        ) : (
          <Button
            testID="CTA_listen"
            appearance="accent"
            isFull
            onPress={() => setListening(true)}>
            Start listening
          </Button>
        )}
        {listenError !== null && (
          <ErrorMessage
            title="Error while listening to available devices"
            error={listenError}
            onDismiss={() => setListenError(null)}
          />
        )}
        {connectionError !== null && (
          <ErrorMessage
            title="Error connecting to device"
            error={connectionError}
            onDismiss={() => setConnectionError(null)}
          />
        )}
        {hasListeningCompleted && (
          <Text
            testID="text_listen-completed"
            typography="body2"
            lx={{ color: "warning" }}>
            The listening completed.
          </Text>
        )}
        {availableDevices.length === 0
          ? isListening &&
            canListen && (
              <Text typography="body2" lx={{ color: "muted" }}>
                Looking for devices…
              </Text>
            )
          : availableDevices.map(device => (
              <DiscoveredDeviceItem
                key={device.id}
                device={device}
                isConnected={connectedDevices.some(
                  ({ id }) => id === device.id,
                )}
                isConnecting={connectingId === device.id}
                onPress={onAvailableDevicePress}
              />
            ))}
      </ScrollView>
      <ListenTransportDrawer
        sheetRef={transportSheetRef}
        options={transportOptions}
        selected={listenTransport}
        onSelect={setSelectedTransport}
      />
    </>
  );
};
