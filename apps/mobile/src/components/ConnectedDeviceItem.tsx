import React from "react";
import { useDmk } from "_providers/dmkProvider";
import { type ConnectedDevice } from "@ledgerhq/device-management-kit";
import { IconButton } from "@ledgerhq/lumen-ui-rnative";
import { Close } from "@ledgerhq/lumen-ui-rnative/symbols";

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
        <IconButton
          testID={`CTA_disconnect-${device.name}`}
          accessibilityLabel="Disconnect"
          appearance="no-background"
          size="sm"
          icon={Close}
          onPress={() => void dmk.disconnect({ sessionId: device.sessionId })}
        />
      }
    />
  );
};
