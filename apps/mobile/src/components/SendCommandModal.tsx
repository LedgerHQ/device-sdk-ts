import React, { useCallback, useEffect, useState } from "react";
import { type CommandProps } from "_common/types.ts";
import { useForm } from "_hooks/useForm";
import { CommandResultStatus } from "@ledgerhq/device-management-kit";
// eslint-disable-next-line no-restricted-imports -- React Native provides a util.inspect polyfill.
import { inspect } from "util";

import { TryItSheet, type TryItSheetRef } from "./TryItSheet";

type SendCommandModalProps = {
  command?: CommandProps<any, any, any>;
  sheetRef: TryItSheetRef;
  onDismiss: () => void;
};

export const SendCommandModal: React.FC<SendCommandModalProps> = ({
  command,
  sheetRef,
  onDismiss,
}) => {
  const { formValues, setFormValue } = useForm(command?.initialValues || {});
  const [loading, setLoading] = useState(false);
  const [output, setOutput] = useState("");

  useEffect(() => {
    setOutput("");
  }, [command]);

  useEffect(() => {
    if (command && command.initialValues) {
      Object.keys(command.initialValues).forEach(key => {
        setFormValue(key, command.initialValues[key]);
      });
    }
  }, [command, setFormValue]);

  const onSend = useCallback(async () => {
    if (command) {
      setOutput("");
      setLoading(true);
      try {
        const response = await command.sendCommand(formValues);
        if (response.status === CommandResultStatus.Error) {
          setOutput(inspect(response, { depth: null })); // Same output as console.log plus it works as well for objects with many nested properties.
        } else {
          setOutput(JSON.stringify(response, null, 2));
        }
      } catch (error) {
        // A rejection, as when the session closes, must not leave the sheet loading.
        setOutput(inspect(error, { depth: null }));
      } finally {
        setLoading(false);
      }
    }
  }, [command, formValues]);

  return (
    <TryItSheet
      sheetRef={sheetRef}
      onDismiss={onDismiss}
      title={command?.title}
      description={command?.description}
      sendLabel="Send command"
      onSend={onSend}
      isLoading={loading}
      output={output}>
      {command && (
        <command.FormComponent values={formValues} setValue={setFormValue} />
      )}
    </TryItSheet>
  );
};
