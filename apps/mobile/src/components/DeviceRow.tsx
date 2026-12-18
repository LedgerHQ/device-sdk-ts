import React from "react";
import { TouchableOpacity } from "react-native";
import { type DeviceModelId } from "@ledgerhq/device-management-kit";
import { Flex, Text } from "@ledgerhq/native-ui";

import { DeviceModelIcon } from "./DeviceModelIcon";

type Props = {
  modelId: DeviceModelId;
  title: string;
  subtitle: React.ReactNode;
  /** What shows at the end of the row: an action or a state. */
  accessory?: React.ReactNode;
  onPress: () => void;
};

/** One device in a list, the whole row pressable. */
export const DeviceRow: React.FC<Props> = ({
  modelId,
  title,
  subtitle,
  accessory,
  onPress,
}) => (
  <TouchableOpacity
    onPress={onPress}
    activeOpacity={0.7}
    accessibilityRole="button">
    <Flex
      backgroundColor="neutral.c20"
      borderRadius={2}
      flexDirection="row"
      alignItems="center"
      columnGap={4}
      px={4}
      py={3}>
      <DeviceModelIcon modelId={modelId} />
      <Flex flex={1}>
        <Text
          variant="body"
          fontWeight="semiBold"
          color="neutral.c100"
          numberOfLines={1}>
          {title}
        </Text>
        {subtitle}
      </Flex>
      {accessory}
    </Flex>
  </TouchableOpacity>
);
