import React from "react";
import { ActivityIndicator } from "react-native";
import { type DiscoveredDevice } from "@ledgerhq/device-management-kit";
import { Text } from "@ledgerhq/native-ui";

import { DeviceRow } from "./DeviceRow";
import { DeviceStatusLine } from "./DeviceStatusLine";

type Props = {
  device: DiscoveredDevice;
  /** Whether the device has a session already: the row then opens it. */
  isConnected: boolean;
  isConnecting: boolean;
  onPress: (_: DiscoveredDevice) => void;
};

/** An available device: the row connects to it, or opens it if connected. */
export const DiscoveredDeviceItem = ({
  device,
  isConnected,
  isConnecting,
  onPress,
}: Props) => (
  <DeviceRow
    modelId={device.deviceModel.model}
    title={device.name}
    subtitle={<DeviceStatusLine transport={device.transport} />}
    onPress={() => onPress(device)}
    accessory={
      isConnecting ? (
        <ActivityIndicator animating />
      ) : isConnected ? (
        <Text variant="small" color="neutral.c70">
          Connected
        </Text>
      ) : null
    }
  />
);
