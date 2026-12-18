import React from "react";
import { ScrollView, Switch } from "react-native";
import { MockServerSessionPanel } from "_components/MockServerSessionPanel";
import { RootScreens } from "_navigators/RootNavigator.constants";
import { useSettings } from "_providers/settingsProvider";
import { Button, Flex, Text } from "@ledgerhq/native-ui";
import { useNavigation } from "@react-navigation/native";
import styled from "styled-components/native";

const SectionTitle = styled(Text).attrs({ variant: "h5" })`
  margin-top: 16px;
  margin-bottom: 8px;
`;

export const SettingsScreen: React.FC = () => {
  const { navigate } = useNavigation();
  const { isPolling, setIsPolling } = useSettings();

  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ padding: 16 }}
      keyboardShouldPersistTaps="handled">
      <SectionTitle>Mock server</SectionTitle>
      <MockServerSessionPanel />

      <SectionTitle>Connection</SectionTitle>
      <Flex flexDirection="row" alignItems="center" columnGap={8}>
        <Flex flex={1}>
          <Text>Poll the device state</Text>
          <Text variant="small" color="neutral.c70">
            For the next connections.
          </Text>
        </Flex>
        <Switch
          testID="input-switch_polling"
          value={isPolling}
          onValueChange={setIsPolling}
        />
      </Flex>

      <SectionTitle>Developer tools</SectionTitle>
      <Button
        type="color"
        size="medium"
        onPress={() => navigate(RootScreens.DevToolsTest)}>
        DevTools test
      </Button>
    </ScrollView>
  );
};
