import React, { useCallback, useEffect, useState } from "react";
import { type DeviceActionProps } from "_common/types.ts";
import {
  SessionDeviceScreen,
  useIsMockServerSession,
} from "_components/SessionDeviceScreen";
import { useForm } from "_hooks/useForm";
import { SessionProvider, useSession } from "_providers/sessionProvider";
import { DeviceActionStatus } from "@ledgerhq/device-management-kit";
import { Box } from "@ledgerhq/lumen-ui-rnative";
// eslint-disable-next-line no-restricted-imports -- React Native provides a util.inspect polyfill.
import { inspect } from "util";

import { TryItSheet, type TryItSheetRef } from "./TryItSheet";

type SendDeviceActionModalProps = {
  deviceAction?: DeviceActionProps<any, any, any, any>;
  sheetRef: TryItSheetRef;
  onDismiss: () => void;
};

export const SendDeviceActionModal: React.FC<SendDeviceActionModalProps> = ({
  deviceAction,
  sheetRef,
  onDismiss,
}) => {
  const { formValues, setFormValue } = useForm(
    deviceAction?.initialValues || {},
  );
  const [loading, setLoading] = useState(false);
  const [output, setOutput] = useState("");
  const hasDeviceScreen = useIsMockServerSession();
  const { device } = useSession();

  useEffect(() => {
    setOutput("");
  }, [deviceAction]);

  useEffect(() => {
    if (deviceAction && deviceAction.initialValues) {
      Object.keys(deviceAction.initialValues).forEach(key => {
        setFormValue(key, deviceAction.initialValues[key]);
      });
    }
  }, [deviceAction, setFormValue]);
  const onSend = useCallback(async () => {
    let subscription = null;
    if (deviceAction) {
      setOutput("");
      setLoading(true);
      const { observable } = deviceAction.executeDeviceAction(formValues);
      subscription = observable.subscribe({
        next: response => {
          if (response.status === DeviceActionStatus.Error) {
            setOutput(inspect(response, { depth: null }));
          } else {
            setOutput(JSON.stringify(response, null, 2));
          }
        },
        error: (error: unknown) => {
          setOutput(inspect(error, { depth: null }));
          setLoading(false);
        },
        complete: () => {
          setLoading(false);
        },
      });
    }
    return () => {
      if (subscription) {
        subscription.unsubscribe();
      }
    };
  }, [deviceAction, formValues]);

  return (
    <TryItSheet
      sheetRef={sheetRef}
      onDismiss={onDismiss}
      title={deviceAction?.title}
      description={deviceAction?.description}
      sendLabel="Send"
      onSend={onSend}
      isLoading={loading}
      loadingContent={
        hasDeviceScreen && (
          <Box lx={{ width: "s256", alignSelf: "center" }}>
            {/* The sheet renders at the app root, outside this session. */}
            <SessionProvider device={device}>
              <SessionDeviceScreen />
            </SessionProvider>
          </Box>
        )
      }
      output={output}>
      {deviceAction && (
        <deviceAction.FormComponent
          values={formValues}
          setValue={setFormValue}
        />
      )}
    </TryItSheet>
  );
};
