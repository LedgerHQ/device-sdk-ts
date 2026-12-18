import React from "react";
import { DeviceTabLayout } from "_components/DeviceTabLayout";
import { useDmk } from "_providers/dmkProvider.tsx";
import { useSession } from "_providers/sessionProvider";
import { hexaStringToBuffer } from "@ledgerhq/device-management-kit";
import { Box, Button, Text, TextInput } from "@ledgerhq/lumen-ui-rnative";

export const SendApduScreen = () => {
  const [apdu, setApdu] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [response, setResponse] = React.useState<string>("");
  const dmk = useDmk();
  const { sessionId } = useSession();

  const onSubmit = async () => {
    const buffer = hexaStringToBuffer(apdu);
    if (buffer) {
      setResponse("");
      setLoading(true);
      await dmk.sendApdu({
        apdu: buffer,
        sessionId,
      });
      setLoading(false);
    }
  };
  return (
    <DeviceTabLayout>
      <Box lx={{ rowGap: "s16" }}>
        <TextInput
          label="APDU"
          multiline
          minLines={3}
          maxLines={10}
          value={apdu}
          onChangeText={setApdu}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <Text typography="body3" lx={{ color: "base" }} selectable>
          {loading ? "Loading..." : response}
        </Text>
      </Box>
      <Button appearance="accent" isFull onPress={onSubmit}>
        Send
      </Button>
    </DeviceTabLayout>
  );
};
