/**
 * Sample React Native App
 * https://github.com/facebook/react-native
 *
 * @format
 */

import React, { useEffect, useMemo, useState } from "react";
import { StatusBar, useColorScheme } from "react-native";
import { RootNavigator } from "_navigators/RootNavigator";
import { getNavigationTheme } from "_navigators/styles.ts";
import { DeviceSessionsProvider } from "_providers/deviceSessionsProvider";
import { DevToolsConnectorProvider } from "_providers/devToolsConnectorProvider";
import { type DmkMockServer, DmkProvider } from "_providers/dmkProvider";
import {
  MockServerProvider,
  type MockServerSession,
  useMockServer,
} from "_providers/mockServerProvider";
import { SettingsProvider } from "_providers/settingsProvider";
import { setOriginToken } from "_services/originToken";
import { StyleProvider } from "@ledgerhq/native-ui";
import styled, { useTheme } from "styled-components/native";

// React Navigation's headers and tab bar handle the safe area.
const Container = styled.View`
  flex: 1;
`;

/**
 * The mock server session the DMK uses, or none for real devices. A session
 * still connecting, or one that failed, keeps the DMK the app has: a DMK needs
 * at least one transport.
 */
const useDmkMockServer = (
  session: MockServerSession,
): DmkMockServer | undefined => {
  const [mockServer, setMockServer] = useState<DmkMockServer>();
  useEffect(() => {
    if (session.status === "off") setMockServer(undefined);
    if (session.status === "ready") {
      setMockServer({ url: session.url, token: session.token });
    }
  }, [session]);
  return mockServer;
};

function StyledApp(): React.JSX.Element {
  const theme = useTheme();
  const navigationTheme = useMemo(() => getNavigationTheme(theme), [theme]);
  const { session } = useMockServer();
  const mockServer = useDmkMockServer(session);
  // A change of mode or session gets a new DMK, and the screens stay open.
  return (
    <DevToolsConnectorProvider>
      <DmkProvider mockServer={mockServer}>
        <DeviceSessionsProvider>
          <SettingsProvider>
            <RootNavigator theme={navigationTheme} />
          </SettingsProvider>
        </DeviceSessionsProvider>
      </DmkProvider>
    </DevToolsConnectorProvider>
  );
}

/** Launch arguments: the e2e tests pass them, and Android reads them. */
type AppProps = {
  originToken?: string;
  /** Starts the app on this mock server, rather than on real devices. */
  mockServerUrl?: string;
  /** The session to join on `mockServerUrl`: a new one when unset. */
  mockServerToken?: string;
};

function App({
  originToken,
  mockServerUrl,
  mockServerToken,
}: AppProps): React.JSX.Element {
  const isDarkMode = useColorScheme() === "dark";
  setOriginToken(originToken);

  return (
    <Container>
      <StatusBar barStyle={isDarkMode ? "light-content" : "dark-content"} />
      <StyleProvider selectedPalette={isDarkMode ? "dark" : "light"}>
        <MockServerProvider
          initialRequest={
            mockServerUrl
              ? { url: mockServerUrl, token: mockServerToken }
              : undefined
          }>
          <StyledApp />
        </MockServerProvider>
      </StyleProvider>
    </Container>
  );
}

export default App;
