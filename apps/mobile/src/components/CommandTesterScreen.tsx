import React, { useCallback, useMemo, useState } from "react";
import { type CommandProps, type ThemeProps } from "_common/types.ts";
import { getCommands } from "_components/Commands.tsx";
import { SendCommandModal } from "_components/SendCommandModal.tsx";
import { useDmk } from "_providers/dmkProvider.tsx";
import { useSession } from "_providers/sessionProvider";
import { Flex, SelectableList } from "@ledgerhq/native-ui";
import styled from "styled-components/native";

import { BottomSafeAreaView } from "./BottomSafeAreaView";
import { DisconnectButton } from "./DisconnectButton";

const SafeView = styled(BottomSafeAreaView)`
  flex: 1;
`;
const Container = styled(Flex)<ThemeProps>`
  background-color: ${({ theme }) => theme.colors.background.main};
  flex: 1;
  padding: 16px;
  justify-content: space-between;
`;

export const CommandTesterScreen: React.FC = () => {
  const dmk = useDmk();
  const { sessionId } = useSession();
  const commands = useMemo(() => getCommands(dmk, sessionId), [sessionId, dmk]);
  const [selectedCommand, selectCommand] =
    useState<CommandProps<any, any, any>>();
  const onSelect = useCallback(
    (commandId: string) => {
      const command = commands.find(c => c.id === commandId);
      selectCommand(command);
      setCommandModalVisibility(true);
    },
    [commands],
  );
  const [isCommandModalVisible, setCommandModalVisibility] = useState(false);
  const onClose = useCallback(() => {
    setCommandModalVisibility(false);
    selectCommand(undefined);
  }, []);

  return (
    <SafeView>
      <Container>
        <SelectableList currentValue={selectedCommand?.id} onChange={onSelect}>
          {commands.map(command => (
            <SelectableList.Element key={command.id} value={command.id}>
              {command.title}
            </SelectableList.Element>
          ))}
        </SelectableList>
        <SendCommandModal
          command={selectedCommand}
          onClose={onClose}
          isOpen={isCommandModalVisible}
        />
        <DisconnectButton sessionId={sessionId} />
      </Container>
    </SafeView>
  );
};
