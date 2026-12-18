import React from "react";
import { useDeviceStatus } from "_providers/deviceSessionsProvider";
import {
  type DeviceSessionId,
  DeviceStatus,
  type TransportIdentifier,
} from "@ledgerhq/device-management-kit";
import { Flex, Text } from "@ledgerhq/native-ui";

/** As the desktop sample colors the device status. */
const statusColor = (status: DeviceStatus) => {
  switch (status) {
    case DeviceStatus.CONNECTED:
      return "success.c50";
    case DeviceStatus.BUSY:
    case DeviceStatus.LOCKED:
      return "warning.c60";
    case DeviceStatus.NOT_CONNECTED:
      return "error.c60";
  }
};

const SessionStatus: React.FC<{ sessionId: DeviceSessionId }> = ({
  sessionId,
}) => {
  const status = useDeviceStatus(sessionId);
  if (!status) return null;

  return (
    <>
      <Text variant="small" color="neutral.c50" mx={2}>
        •
      </Text>
      <Text
        testID="text_device-connection-status"
        variant="small"
        color={statusColor(status)}>
        {status}
      </Text>
    </>
  );
};

/** A device's transport, then its status when it has a session. */
export const DeviceStatusLine: React.FC<{
  transport: TransportIdentifier;
  sessionId?: DeviceSessionId;
}> = ({ transport, sessionId }) => (
  <Flex flexDirection="row">
    <Text variant="small" color="neutral.c80">
      {transport}
    </Text>
    {sessionId !== undefined && <SessionStatus sessionId={sessionId} />}
  </Flex>
);
