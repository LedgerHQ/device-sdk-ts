import React from "react";
import { useConnectedDevice } from "_providers/deviceSessionsProvider";
import { type DeviceSessionId } from "@ledgerhq/device-management-kit";
import { Flex, Text } from "@ledgerhq/native-ui";

import { getConnectedDeviceLabel } from "./ConnectedDeviceItem";
import { DeviceModelIcon } from "./DeviceModelIcon";
import { DeviceStatusLine } from "./DeviceStatusLine";

/**
 * The model icon and the name or model of a session's device, over its
 * transport and status.
 */
export const DeviceHeaderTitle: React.FC<{ sessionId: DeviceSessionId }> = ({
  sessionId,
}) => {
  const device = useConnectedDevice(sessionId);
  if (!device) return null;

  return (
    <Flex flexDirection="row" alignItems="center" columnGap={3} flexShrink={1}>
      <DeviceModelIcon modelId={device.modelId} />
      <Flex flexShrink={1}>
        <Text
          variant="body"
          fontWeight="semiBold"
          color="neutral.c100"
          numberOfLines={1}>
          {getConnectedDeviceLabel(device)}
        </Text>
        <DeviceStatusLine transport={device.transport} sessionId={sessionId} />
      </Flex>
    </Flex>
  );
};
