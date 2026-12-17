import React from "react";
import { type DeviceModelId } from "@ledgerhq/device-management-kit";
import {
  ListItem,
  ListItemContent,
  ListItemLeading,
  ListItemTitle,
  ListItemTrailing,
} from "@ledgerhq/lumen-ui-rnative";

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
  <ListItem onPress={onPress} accessibilityRole="button">
    <ListItemLeading>
      <DeviceModelIcon modelId={modelId} />
      <ListItemContent>
        <ListItemTitle numberOfLines={1}>{title}</ListItemTitle>
        {subtitle}
      </ListItemContent>
    </ListItemLeading>
    {accessory ? <ListItemTrailing>{accessory}</ListItemTrailing> : null}
  </ListItem>
);
