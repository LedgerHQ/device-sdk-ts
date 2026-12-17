import React from "react";
import { ScrollView } from "react-native";
import { type ThemeProps } from "_common/types.ts";
import { SessionDeviceScreen } from "_components/SessionDeviceScreen";
import { useIsFocused } from "@react-navigation/native";
import styled from "styled-components/native";

import { BottomSafeAreaView } from "./BottomSafeAreaView";

const SafeView = styled(BottomSafeAreaView)`
  flex: 1;
  background-color: ${({ theme }: ThemeProps) => theme.colors.background.main};
`;

/** Only in the tabs of a mock server device: see `DeviceNavigator`. */
export const DeviceScreenTabScreen = () => {
  // Tabs stay mounted when left, and the screen polls while mounted.
  const isFocused = useIsFocused();

  return (
    <SafeView>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {isFocused ? <SessionDeviceScreen /> : null}
      </ScrollView>
    </SafeView>
  );
};
