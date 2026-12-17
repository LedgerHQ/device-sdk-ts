import React from "react";
import { DeviceModelId } from "@ledgerhq/device-management-kit";
import { Flex, Nano, NanoGen5, Stax } from "@ledgerhq/lumen-ui-rnative/symbols";

/** As Ledger Wallet maps the models: one icon for every Nano before Gen5. */
export const DeviceModelIcon: React.FC<{ modelId: DeviceModelId }> = ({
  modelId,
}) => {
  switch (modelId) {
    case DeviceModelId.STAX:
      return <Stax size={24} />;
    case DeviceModelId.FLEX:
      return <Flex size={24} />;
    case DeviceModelId.APEX:
      return <NanoGen5 size={24} />;
    case DeviceModelId.NANO_S:
    case DeviceModelId.NANO_SP:
    case DeviceModelId.NANO_X:
    default:
      return <Nano size={24} />;
  }
};
