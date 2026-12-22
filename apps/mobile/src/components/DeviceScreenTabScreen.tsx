import React from "react";
import { ScrollView } from "react-native";
import { SessionDeviceScreen } from "_components/SessionDeviceScreen";
import { useIsFocused } from "@react-navigation/native";

/** Only in the tabs of a mock server device: see `DeviceNavigator`. */
export const DeviceScreenTabScreen = () => {
  // Tabs stay mounted when left, and the screen polls while mounted.
  const isFocused = useIsFocused();

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16 }}>
      {isFocused ? <SessionDeviceScreen /> : null}
    </ScrollView>
  );
};
