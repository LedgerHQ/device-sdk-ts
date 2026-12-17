import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { ActivityIndicator, ScrollView, TouchableOpacity } from "react-native";
import { type ThemeProps } from "_common/types.ts";
import { RootScreens } from "_navigators/RootNavigator.constants.ts";
import { useConnectedDevices } from "_providers/deviceSessionsProvider";
import { useDmk } from "_providers/dmkProvider.tsx";
import { useMockServer } from "_providers/mockServerProvider";
import { useSettings } from "_providers/settingsProvider";
import {
  type DeviceSessionId,
  type DiscoveredDevice,
  type TransportIdentifier,
} from "@ledgerhq/device-management-kit";
import { mockserverIdentifier } from "@ledgerhq/device-transport-kit-mockserver";
import { rnBleTransportIdentifier } from "@ledgerhq/device-transport-kit-react-native-ble";
import { rnHidTransportIdentifier } from "@ledgerhq/device-transport-kit-react-native-hid";
import { Button, Flex, Icons, Text } from "@ledgerhq/native-ui";
import { useIsFocused, useNavigation } from "@react-navigation/native";
import { type Subscription } from "rxjs";
import styled, { useTheme } from "styled-components/native";

import { ConnectedDeviceItem } from "./ConnectedDeviceItem";
import { DiscoveredDeviceItem } from "./DiscoveredDeviceItem";
import {
  ListenTransportDrawer,
  type ListenTransportOption,
} from "./ListenTransportDrawer";

/** The transports the DMK has in each mode: see `buildDefaultDmk`. */
const REAL_DEVICE_TRANSPORTS: ListenTransportOption[] = [
  { transport: rnBleTransportIdentifier, label: "BLE" },
  { transport: rnHidTransportIdentifier, label: "USB" },
];
const MOCK_SERVER_TRANSPORTS: ListenTransportOption[] = [
  { transport: mockserverIdentifier, label: "Mock server" },
];

const Container = styled.SafeAreaView`
  flex: 1;
  background-color: ${({ theme }: ThemeProps) => theme.colors.background.main};
`;

const SectionLabel = styled(Text).attrs({
  variant: "small",
  fontWeight: "semiBold",
  color: "neutral.c70",
  uppercase: true,
})``;

const ErrorBanner = styled.View`
  background-color: ${({ theme }: ThemeProps) => theme.colors.error.c60};
  padding: 12px;
  margin-top: 12px;
  border-radius: 8px;
`;

const ErrorText = styled(Text)`
  color: ${({ theme }: ThemeProps) => theme.colors.neutral.c00};
  font-size: 14px;
`;

const ErrorTitle = styled(Text)`
  color: ${({ theme }: ThemeProps) => theme.colors.neutral.c00};
  font-size: 16px;
  font-weight: bold;
  margin-bottom: 8px;
`;

const ErrorMessage: React.FC<{
  title: string;
  error: unknown;
  onDismiss: () => void;
}> = ({ title, error, onDismiss }) => (
  <ErrorBanner>
    <ErrorTitle>{title}</ErrorTitle>
    <ErrorText>{JSON.stringify(error, null, 2)}</ErrorText>
    <Button
      type="shade"
      size="small"
      onPress={onDismiss}
      style={{ marginTop: 12, alignSelf: "flex-start" }}>
      Dismiss
    </Button>
  </ErrorBanner>
);

/** Which devices the listening finds, from the transports it uses. */
const transportsDescription = (
  options: ListenTransportOption[],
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
  const { colors } = useTheme();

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
  const [isTransportDrawerOpen, setIsTransportDrawerOpen] = useState(false);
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
    <Container>
      <ScrollView contentContainerStyle={{ padding: 16, rowGap: 8 }}>
        <SectionLabel>Connected</SectionLabel>
        {connectedDevices.length === 0 ? (
          <Text variant="paragraph" color="neutral.c70">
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

        <Flex mt={8}>
          <SectionLabel>Available</SectionLabel>
        </Flex>
        {canListen && (
          <TouchableOpacity
            testID="CTA_listen-transport"
            accessibilityRole="button"
            accessibilityLabel="Choose the transports to listen on"
            style={{ alignSelf: "flex-start" }}
            onPress={() => setIsTransportDrawerOpen(true)}>
            <Flex
              flexDirection="row"
              alignItems="center"
              columnGap={2}
              borderWidth={1}
              borderColor="neutral.c40"
              borderRadius={32}
              px={4}
              py={2}>
              <Text variant="small" color="neutral.c100">
                {transportsDescription(transportOptions, listenTransport)}
              </Text>
              <Icons.ChevronDown size="XS" color={colors.neutral.c70} />
            </Flex>
          </TouchableOpacity>
        )}
        {!canListen ? (
          <Button testID="CTA_listen" type="shade" disabled>
            {mockServerSession.status === "error"
              ? `Mock server unavailable: ${mockServerSession.error}`
              : "Connecting to the mock server…"}
          </Button>
        ) : isListening ? (
          <Button
            testID="CTA_listen"
            type="shade"
            Icon={<ActivityIndicator color={colors.neutral.c100} />}
            iconPosition="left"
            onPress={() => setListening(false)}>
            Stop listening
          </Button>
        ) : (
          <Button
            testID="CTA_listen"
            type="color"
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
            variant="paragraph"
            color="warning.c60">
            The listening completed.
          </Text>
        )}
        {availableDevices.length === 0
          ? isListening &&
            canListen && (
              <Text variant="paragraph" color="neutral.c70">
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
        isOpen={isTransportDrawerOpen}
        onClose={() => setIsTransportDrawerOpen(false)}
        options={transportOptions}
        selected={listenTransport}
        onSelect={setSelectedTransport}
      />
    </Container>
  );
};
