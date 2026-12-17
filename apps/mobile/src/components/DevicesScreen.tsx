import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, Switch } from "react-native";
import { type ThemeProps } from "_common/types.ts";
import { RootScreens } from "_navigators/RootNavigator.constants.ts";
import { useConnectedDevices } from "_providers/deviceSessionsProvider";
import { useDmk } from "_providers/dmkProvider.tsx";
import {
  type MockServerSession,
  useMockServer,
} from "_providers/mockServerProvider";
import { useSettings } from "_providers/settingsProvider";
import {
  type DeviceSessionId,
  type DiscoveredDevice,
} from "@ledgerhq/device-management-kit";
import { rnHidTransportIdentifier } from "@ledgerhq/device-transport-kit-react-native-hid";
import { Button, Flex, Text } from "@ledgerhq/native-ui";
import { useIsFocused, useNavigation } from "@react-navigation/native";
import { first } from "rxjs/operators";
import styled from "styled-components/native";

import { ConnectedDeviceItem } from "./ConnectedDeviceItem";
import { DiscoveredDeviceItem } from "./DiscoveredDeviceItem";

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

/** Where the devices come from: see the mock server setting. */
const sourceDescription = (session: MockServerSession) => {
  switch (session.status) {
    case "off":
      return "Bluetooth and USB devices.";
    case "connecting":
      return "Connecting to the mock server…";
    case "ready":
      return "Mock server session ready";
    case "error":
      return `Mock server unavailable: ${session.error}`;
  }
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

  const isFocused = useIsFocused();

  useEffect(() => {
    if (!isListening || !isFocused || !canListen) return;

    const subscription = dmk.listenToAvailableDevices({}).subscribe({
      next: setAvailableDevices,
      error: err => {
        console.error("[dmk.listenToAvailableDevices] error", err);
        setIsListening(false);
        setListenError(err);
      },
      complete: () => {
        console.log("[dmk.listenToAvailableDevices] complete");
        setIsListening(false);
      },
    });

    return () => {
      subscription.unsubscribe();
      void dmk.stopDiscovering();
      setAvailableDevices([]);
    };
  }, [dmk, isListening, isFocused, canListen]);

  const setListening = (listening: boolean) => {
    if (listening) {
      setListenError(null);
      setConnectionError(null);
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

  const [autoConnectingToFirstHidDevice, setAutoConnectingToFirstHidDevice] =
    useState(false);

  useEffect(() => {
    if (autoConnectingToFirstHidDevice) {
      let dead = false;
      const subscription = dmk
        .listenToAvailableDevices({ transport: rnHidTransportIdentifier })
        .pipe(first(devices => devices.length > 0))
        .subscribe({
          next: devices => {
            if (devices.length > 0 && !dead) {
              void onConnect(devices[0]);
              setAutoConnectingToFirstHidDevice(false);
              subscription.unsubscribe();
            }
          },
        });
      return () => {
        dead = true;
        subscription.unsubscribe();
      };
    }
  }, [onConnect, autoConnectingToFirstHidDevice, dmk]);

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

        <Flex flexDirection="row" alignItems="center" mt={8}>
          <Flex flex={1}>
            <SectionLabel>Available</SectionLabel>
            <Text
              testID="text_device-source"
              variant="small"
              color="neutral.c70">
              {sourceDescription(mockServerSession)}
            </Text>
          </Flex>
          {isListening && canListen && <ActivityIndicator animating />}
          <Text variant="paragraph" color="neutral.c100" ml={3}>
            Listen
          </Text>
          <Switch
            testID="input-switch_listen"
            value={isListening}
            disabled={!canListen}
            onValueChange={setListening}
          />
        </Flex>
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
        {availableDevices.length === 0 ? (
          <Text variant="paragraph" color="neutral.c70">
            {isListening
              ? "Looking for devices…"
              : "Turn on Listen to find devices."}
          </Text>
        ) : (
          availableDevices.map(device => (
            <DiscoveredDeviceItem
              key={device.id}
              device={device}
              isConnected={connectedDevices.some(({ id }) => id === device.id)}
              isConnecting={connectingId === device.id}
              onPress={onAvailableDevicePress}
            />
          ))
        )}

        {usesRealDevices && (
          <Flex flexDirection="row" alignItems="center" columnGap={4} mt={8}>
            <Button
              type="shade"
              size="small"
              onPress={() =>
                setAutoConnectingToFirstHidDevice(
                  !autoConnectingToFirstHidDevice,
                )
              }>
              {autoConnectingToFirstHidDevice
                ? "Cancel auto connect"
                : "Auto connect to first HID device"}
            </Button>
            {autoConnectingToFirstHidDevice && <ActivityIndicator animating />}
          </Flex>
        )}
      </ScrollView>
    </Container>
  );
};
