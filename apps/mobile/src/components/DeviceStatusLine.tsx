import React from "react";
import { useDeviceStatus } from "_providers/deviceSessionsProvider";
import {
  type DeviceSessionId,
  DeviceStatus,
  type TransportIdentifier,
} from "@ledgerhq/device-management-kit";
import { Box, Text } from "@ledgerhq/lumen-ui-rnative";

/** As the desktop sample colors the device status. */
const statusColor = (status: DeviceStatus) => {
  switch (status) {
    case DeviceStatus.CONNECTED:
      return "success";
    case DeviceStatus.BUSY:
    case DeviceStatus.LOCKED:
      return "warning";
    case DeviceStatus.NOT_CONNECTED:
      return "error";
  }
};

const SessionStatus: React.FC<{ sessionId: DeviceSessionId }> = ({
  sessionId,
}) => {
  const status = useDeviceStatus(sessionId);
  if (!status) return null;

  return (
    <>
      <Text
        typography="body3"
        lx={{ color: "mutedSubtle", marginHorizontal: "s8" }}>
        •
      </Text>
      <Text
        testID="text_device-connection-status"
        typography="body3"
        lx={{ color: statusColor(status) }}>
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
  <Box lx={{ flexDirection: "row" }}>
    <Text typography="body3" lx={{ color: "muted" }}>
      {transport}
    </Text>
    {sessionId !== undefined && <SessionStatus sessionId={sessionId} />}
  </Box>
);
