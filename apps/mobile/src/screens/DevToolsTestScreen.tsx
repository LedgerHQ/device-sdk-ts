import React, { useEffect, useState } from "react";
import { ScrollView, TextInput } from "react-native";
import { BottomSafeAreaView } from "_components/BottomSafeAreaView";
import { useDevToolsConnector } from "_providers/devToolsConnectorProvider";
import { type Connector } from "@ledgerhq/device-management-kit-devtools-core";
import type { Message } from "@ledgerhq/device-management-kit-devtools-rozenite/src/shared/PluginEvents";
import { Box, Button, Text } from "@ledgerhq/lumen-ui-rnative";

export function DevToolsTestScreen() {
  const connector = useDevToolsConnector();
  if (!connector) {
    return <Text lx={{ color: "base" }}>Connector loading...</Text>;
  }
  return (
    <BottomSafeAreaView style={{ flex: 1 }}>
      <Text lx={{ color: "base" }}>DevToolsTestScreen</Text>
      <Dashboard connector={connector} />
    </BottomSafeAreaView>
  );
}

const Dashboard: React.FC<{ connector: Connector }> = ({ connector }) => {
  const [receivedMessages, setReceivedMessages] = useState<Message[]>([]);
  const [sentMessages, setSentMessages] = useState<Message[]>([]);

  useEffect(() => {
    const subscription = connector.listenToMessages((type, payload) => {
      setReceivedMessages(prev => [...prev, { type, payload }]);
      console.log(type, payload);
    });
    return () => {
      subscription.unsubscribe();
    };
  }, [connector]);

  const sendMessage = (type: string, payload: string) => {
    connector.sendMessage(type, payload);
    setSentMessages(prev => [...prev, { type, payload }]);
  };

  return (
    <Box lx={{ flex: 1, padding: "s16" }}>
      <Box lx={{ flexDirection: "row", flex: 1 }}>
        {/* Left Pane: Sent Messages */}
        <Box lx={{ flex: 1, marginRight: "s8" }}>
          <Box lx={{ marginBottom: "s16" }}>
            <Text typography="heading2SemiBold" lx={{ color: "base" }}>
              Sent Messages
            </Text>
          </Box>
          <MessageSender onSend={sendMessage} />
          <ScrollView style={{ flex: 1, marginTop: 16 }}>
            {sentMessages.map((msg, idx) => (
              <Box
                key={idx}
                lx={{
                  marginBottom: "s8",
                  padding: "s8",
                  backgroundColor: "mutedTransparent",
                  borderRadius: "xs",
                }}>
                <Text typography="body2SemiBold" lx={{ color: "base" }}>
                  {msg.type}:
                </Text>
                <Text typography="body2" lx={{ color: "base" }}>
                  {msg.payload}
                </Text>
              </Box>
            ))}
          </ScrollView>
        </Box>

        {/* Right Pane: Received Messages */}
        <Box lx={{ flex: 1, marginLeft: "s8" }}>
          <Box lx={{ marginBottom: "s16" }}>
            <Text typography="heading2SemiBold" lx={{ color: "base" }}>
              Received Messages
            </Text>
          </Box>
          <ScrollView style={{ flex: 1 }}>
            {receivedMessages.map((msg, idx) => (
              <Box
                key={idx}
                lx={{
                  marginBottom: "s8",
                  padding: "s8",
                  backgroundColor: "surface",
                  borderRadius: "xs",
                }}>
                <Text typography="body2SemiBold" lx={{ color: "base" }}>
                  {msg.type}:
                </Text>
                <Text typography="body2" lx={{ color: "base" }}>
                  {msg.payload}
                </Text>
              </Box>
            ))}
          </ScrollView>
        </Box>
      </Box>
    </Box>
  );
};

interface MessageSenderProps {
  onSend: (type: string, payload: string) => void;
}

const MessageSender: React.FC<MessageSenderProps> = ({ onSend }) => {
  const [type, setType] = useState("");
  const [payload, setPayload] = useState("");

  return (
    <Box lx={{ flexDirection: "column", gap: "s8" }}>
      <TextInput
        value={type}
        placeholder="Type"
        onChangeText={setType}
        style={{
          borderWidth: 1,
          borderColor: "#ddd",
          padding: 8,
          borderRadius: 4,
        }}
      />
      <TextInput
        value={payload}
        placeholder="Payload"
        onChangeText={setPayload}
        style={{
          borderWidth: 1,
          borderColor: "#ddd",
          padding: 8,
          borderRadius: 4,
        }}
      />
      <Button
        appearance="accent"
        onPress={() => {
          if (type && payload) {
            onSend(type, payload);
            setType("");
            setPayload("");
          }
        }}>
        Send Message
      </Button>
    </Box>
  );
};
