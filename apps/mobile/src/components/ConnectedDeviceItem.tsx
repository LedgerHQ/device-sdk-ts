import React from "react";
import { TouchableOpacity } from "react-native";
import { useDmk } from "_providers/dmkProvider";
import { type ConnectedDevice } from "@ledgerhq/device-management-kit";
import { Icons } from "@ledgerhq/native-ui";
import { useTheme } from "styled-components/native";

import { DeviceRow } from "./DeviceRow";
import { DeviceStatusLine } from "./DeviceStatusLine";

/** The name of a connected device, or its model when it has no name. */
export const getConnectedDeviceLabel = (device: ConnectedDevice) =>
  device.name || device.modelId;

type Props = {
  device: ConnectedDevice;
  onPress: (_: ConnectedDevice) => void;
};

/** A connected device: the row opens it, the cross disconnects it. */
export const ConnectedDeviceItem = ({ device, onPress }: Props) => {
  const dmk = useDmk();
  const { colors } = useTheme();

  return (
    <DeviceRow
      modelId={device.modelId}
      title={getConnectedDeviceLabel(device)}
      subtitle={
        <DeviceStatusLine
          transport={device.transport}
          sessionId={device.sessionId}
        />
      }
      onPress={() => onPress(device)}
      accessory={
        <TouchableOpacity
          testID={`CTA_disconnect-${device.name}`}
          accessibilityRole="button"
          accessibilityLabel="Disconnect"
          hitSlop={12}
          onPress={() => void dmk.disconnect({ sessionId: device.sessionId })}>
          <Icons.Close size="S" color={colors.neutral.c70} />
        </TouchableOpacity>
      }
    />
  );
};
