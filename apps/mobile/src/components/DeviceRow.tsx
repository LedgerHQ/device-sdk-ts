import React from "react";
import { type DeviceModelId } from "@ledgerhq/device-management-kit";
import {
  Card,
  CardContent,
  CardContentTitle,
  CardHeader,
  CardLeading,
  CardTrailing,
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

/** One device in a list, as a card: the whole card is pressable. */
export const DeviceRow: React.FC<Props> = ({
  modelId,
  title,
  subtitle,
  accessory,
  onPress,
}) => (
  <Card onPress={onPress}>
    <CardHeader>
      <CardLeading>
        <DeviceModelIcon modelId={modelId} />
        <CardContent>
          <CardContentTitle>{title}</CardContentTitle>
          {subtitle}
        </CardContent>
      </CardLeading>
      {accessory ? <CardTrailing>{accessory}</CardTrailing> : null}
    </CardHeader>
  </Card>
);
