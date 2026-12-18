import React, { useCallback, useMemo, useState } from "react";
import { type DeviceActionProps } from "_common/types.ts";
import { getDeviceActions } from "_components/DeviceActions.tsx";
import { SendDeviceActionModal } from "_components/SendDeviceActionModal.tsx";
import { useDmk } from "_providers/dmkProvider.tsx";
import { useSession } from "_providers/sessionProvider";
import {
  MenuList,
  MenuListItem,
  useBottomSheetRef,
} from "@ledgerhq/lumen-ui-rnative";

import { DeviceTabLayout } from "./DeviceTabLayout";
import { DisconnectButton } from "./DisconnectButton";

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
  const sheetRef = useBottomSheetRef();
  const [selectedDeviceAction, selectDeviceAction] =
    useState<DeviceActionProps<any, any, any, any>>();
  const onSelect = useCallback(
    (deviceActionId: string) => {
      const deviceAction = deviceActions.find(da => da.id === deviceActionId);
      selectDeviceAction(deviceAction);
      sheetRef.current?.present();
    },
    [deviceActions, sheetRef],
  );
  const onDismiss = useCallback(() => selectDeviceAction(undefined), []);

  return (
    <DeviceTabLayout>
      <MenuList>
        {deviceActions.map(deviceAction => (
          <MenuListItem
            key={deviceAction.id}
            label={deviceAction.title}
            onPress={() => onSelect(deviceAction.id)}
          />
        ))}
      </MenuList>
      <SendDeviceActionModal
        deviceAction={selectedDeviceAction}
        sheetRef={sheetRef}
        onDismiss={onDismiss}
      />
      <DisconnectButton sessionId={sessionId} />
    </DeviceTabLayout>
  );
};
