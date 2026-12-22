import React from "react";
import { ScrollView } from "react-native";
import { MockServerSessionPanel } from "_components/MockServerSessionPanel";
import { RootScreens } from "_navigators/RootNavigator.constants";
import { useSettings } from "_providers/settingsProvider";
import {
  Button,
  ListItem,
  ListItemContent,
  ListItemDescription,
  ListItemTitle,
  ListItemTrailing,
  Subheader,
  SubheaderTitle,
  Switch,
} from "@ledgerhq/lumen-ui-rnative";
import { useNavigation } from "@react-navigation/native";

const SectionTitle: React.FC<{ children: string }> = ({ children }) => (
  <Subheader lx={{ marginTop: "s16", marginBottom: "s8" }}>
    <SubheaderTitle>{children}</SubheaderTitle>
  </Subheader>
);

export const SettingsScreen: React.FC = () => {
  const { navigate } = useNavigation();
  const {
    isPolling,
    setIsPolling,
    isOpeningConnectedDevice,
    setIsOpeningConnectedDevice,
  } = useSettings();

  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ padding: 16 }}
      keyboardShouldPersistTaps="handled">
      <SectionTitle>Mock server</SectionTitle>
      <MockServerSessionPanel />

      <SectionTitle>Connection</SectionTitle>
      <ListItem>
        <ListItemContent>
          <ListItemTitle>Poll the device state</ListItemTitle>
          <ListItemDescription>For the next connections.</ListItemDescription>
        </ListItemContent>
        <ListItemTrailing>
          <Switch
            testID="input-switch_polling"
            checked={isPolling}
            onCheckedChange={setIsPolling}
          />
        </ListItemTrailing>
      </ListItem>
      <ListItem>
        <ListItemContent>
          <ListItemTitle>Open the device after connecting</ListItemTitle>
          <ListItemDescription>
            When off, the devices screen stays open. Tap a connected device to
            open it.
          </ListItemDescription>
        </ListItemContent>
        <ListItemTrailing>
          <Switch
            testID="input-switch_open-connected-device"
            checked={isOpeningConnectedDevice}
            onCheckedChange={setIsOpeningConnectedDevice}
          />
        </ListItemTrailing>
      </ListItem>

      <SectionTitle>Developer tools</SectionTitle>
      <Button
        appearance="accent"
        isFull
        onPress={() => navigate(RootScreens.DevToolsTest)}>
        DevTools test
      </Button>
    </ScrollView>
  );
};
