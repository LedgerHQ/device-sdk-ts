import React, { useCallback, useMemo, useState } from "react";
import { type CommandProps } from "_common/types.ts";
import { getCommands } from "_components/Commands.tsx";
import { SendCommandModal } from "_components/SendCommandModal.tsx";
import { useDmk } from "_providers/dmkProvider.tsx";
import { useSession } from "_providers/sessionProvider";
import {
  MenuList,
  MenuListItem,
  useBottomSheetRef,
} from "@ledgerhq/lumen-ui-rnative";

import { DeviceTabLayout } from "./DeviceTabLayout";
import { DisconnectButton } from "./DisconnectButton";

export const CommandTesterScreen: React.FC = () => {
  const dmk = useDmk();
  const { sessionId } = useSession();
  const commands = useMemo(() => getCommands(dmk, sessionId), [sessionId, dmk]);
  const sheetRef = useBottomSheetRef();
  const [selectedCommand, selectCommand] =
    useState<CommandProps<any, any, any>>();
  const onSelect = useCallback(
    (commandId: string) => {
      const command = commands.find(c => c.id === commandId);
      selectCommand(command);
      sheetRef.current?.present();
    },
    [commands, sheetRef],
  );
  const onDismiss = useCallback(() => selectCommand(undefined), []);

  return (
    <DeviceTabLayout>
      <MenuList>
        {commands.map(command => (
          <MenuListItem
            key={command.id}
            label={command.title}
            onPress={() => onSelect(command.id)}
          />
        ))}
      </MenuList>
      <SendCommandModal
        command={selectedCommand}
        sheetRef={sheetRef}
        onDismiss={onDismiss}
      />
      <DisconnectButton sessionId={sessionId} />
    </DeviceTabLayout>
  );
};
