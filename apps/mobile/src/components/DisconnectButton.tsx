import React from "react";
import { useDmk } from "_providers/dmkProvider";
import { Button } from "@ledgerhq/lumen-ui-rnative";

export const DisconnectButton: React.FC<{ sessionId: string }> = ({
  sessionId,
}) => {
  const dmk = useDmk();

  return (
    <Button
      appearance="base"
      isFull
      onPress={() => dmk.disconnect({ sessionId })}>
      Disconnect
    </Button>
  );
};
