/**
 * Sample React Native App
 * https://github.com/facebook/react-native
 *
 * @format
 */

import React, { useEffect, useMemo, useState } from "react";
import { StatusBar, useColorScheme } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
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
import { ledgerLiveThemes } from "@ledgerhq/lumen-design-core";
import {
  BottomSheetModalProvider,
  ThemeProvider,
  useTheme,
} from "@ledgerhq/lumen-ui-rnative";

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

function ThemedApp(): React.JSX.Element {
  const { theme, colorScheme } = useTheme();
  const navigationTheme = useMemo(
    () => getNavigationTheme(theme, colorScheme === "dark" ? "dark" : "light"),
    [theme, colorScheme],
  );
  const { session } = useMockServer();
  const mockServer = useDmkMockServer(session);
  // A change of mode or session gets a new DMK, and the screens stay open.
  return (
    <DevToolsConnectorProvider>
      <DmkProvider mockServer={mockServer}>
        <DeviceSessionsProvider>
          <SettingsProvider>
            {/* Inside the app providers: a sheet renders at this provider. */}
            <BottomSheetModalProvider>
              <RootNavigator theme={navigationTheme} />
            </BottomSheetModalProvider>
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
  const colorScheme = useColorScheme() === "dark" ? "dark" : "light";
  setOriginToken(originToken);

  return (
    // React Navigation's headers and tab bar handle the safe area.
    <SafeAreaProvider>
      <StatusBar
        barStyle={colorScheme === "dark" ? "light-content" : "dark-content"}
      />
      <ThemeProvider
        themes={ledgerLiveThemes}
        colorScheme={colorScheme}
        locale="en">
        <GestureHandlerRootView style={{ flex: 1 }}>
          <MockServerProvider
            initialRequest={
              mockServerUrl
                ? { url: mockServerUrl, token: mockServerToken }
                : undefined
            }>
            <ThemedApp />
          </MockServerProvider>
        </GestureHandlerRootView>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

export default App;
