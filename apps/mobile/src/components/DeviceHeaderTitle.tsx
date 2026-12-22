import React from "react";
import { Platform, StyleSheet } from "react-native";
import { useConnectedDevice } from "_providers/deviceSessionsProvider";
import { type DeviceSessionId } from "@ledgerhq/device-management-kit";
import { Box, Text } from "@ledgerhq/lumen-ui-rnative";

import { getConnectedDeviceLabel } from "./ConnectedDeviceItem";
import { DeviceModelIcon } from "./DeviceModelIcon";
import { DeviceStatusLine } from "./DeviceStatusLine";

const styles = StyleSheet.create({
  // Android starts a header title 72 dp from the edge, the place of a text
  // title. Before an icon, that leaves too much space after the back arrow.
  title: Platform.OS === "android" ? { marginStart: -16 } : {},
});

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
    <Box
      lx={{
        flexDirection: "row",
        alignItems: "center",
        columnGap: "s12",
        flexShrink: 1,
      }}
      style={styles.title}>
      <DeviceModelIcon modelId={device.modelId} />
      <Box lx={{ flexShrink: 1 }}>
        <Text
          typography="body2SemiBold"
          lx={{ color: "base" }}
          numberOfLines={1}>
          {getConnectedDeviceLabel(device)}
        </Text>
        <DeviceStatusLine transport={device.transport} sessionId={sessionId} />
      </Box>
    </Box>
  );
};
