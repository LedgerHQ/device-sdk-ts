import React from "react";
import { type DiscoveredDevice } from "@ledgerhq/device-management-kit";
import { Spinner, Tag } from "@ledgerhq/lumen-ui-rnative";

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
        <Spinner size={20} />
      ) : isConnected ? (
        <Tag label="Connected" appearance="success" size="sm" />
      ) : null
    }
  />
);
