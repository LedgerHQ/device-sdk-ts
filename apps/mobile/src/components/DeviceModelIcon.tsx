import React from "react";
import { DeviceModelId } from "@ledgerhq/device-management-kit";
import { Icons, IconsLegacy } from "@ledgerhq/native-ui";

export const DeviceModelIcon: React.FC<{ modelId: DeviceModelId }> = ({
  modelId,
}) => {
  switch (modelId) {
    case DeviceModelId.NANO_S:
    case DeviceModelId.NANO_SP:
      return <IconsLegacy.NanoSFoldedMedium size={24} />;
    case DeviceModelId.STAX:
      return <IconsLegacy.StaxMedium size={24} />;
    case DeviceModelId.FLEX:
      return <Icons.Flex />;
    case DeviceModelId.NANO_X:
    default:
      return <IconsLegacy.NanoXFoldedMedium size={24} />;
  }
};
