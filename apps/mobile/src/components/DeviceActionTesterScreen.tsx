import React, { useCallback, useMemo, useState } from "react";
import { type DeviceActionProps, type ThemeProps } from "_common/types.ts";
import { getDeviceActions } from "_components/DeviceActions.tsx";
import { SendDeviceActionModal } from "_components/SendDeviceActionModal.tsx";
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

export const DeviceActionTesterScreen = () => {
  const dmk = useDmk();
  const {
    sessionId,
    device: { modelId },
  } = useSession();
  const deviceActions = useMemo(
    () => getDeviceActions(dmk, sessionId, modelId),
    [dmk, sessionId, modelId],
  );
  const [selectedDeviceAction, selectDeviceAction] =
    useState<DeviceActionProps<any, any, any, any>>();
  const onSelect = useCallback(
    (deviceActionId: string) => {
      const deviceAction = deviceActions.find(da => da.id === deviceActionId);
      selectDeviceAction(deviceAction);
      setDeviceActionModalVisibility(true);
    },
    [deviceActions],
  );
  const [isDeviceActionModalVisible, setDeviceActionModalVisibility] =
    useState(false);
  const onClose = useCallback(() => {
    setDeviceActionModalVisibility(false);
    selectDeviceAction(undefined);
  }, []);

  return (
    <SafeView>
      <Container>
        <SelectableList
          currentValue={selectedDeviceAction?.id}
          onChange={onSelect}>
          {deviceActions.map(deviceAction => (
            <SelectableList.Element
              key={deviceAction.id}
              value={deviceAction.id}>
              {deviceAction.title}
            </SelectableList.Element>
          ))}
        </SelectableList>
        <SendDeviceActionModal
          deviceAction={selectedDeviceAction}
          onClose={onClose}
          isOpen={isDeviceActionModalVisible}
        />
        <DisconnectButton sessionId={sessionId} />
      </Container>
    </SafeView>
  );
};
