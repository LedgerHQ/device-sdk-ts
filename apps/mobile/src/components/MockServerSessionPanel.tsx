import React, { useEffect, useState } from "react";
import { Linking, Switch } from "react-native";
import { type ThemeProps } from "_common/types.ts";
import {
  DEFAULT_MOCK_SERVER_URL,
  useMockServer,
} from "_providers/mockServerProvider";
import { BaseInput, Button, Flex, Text } from "@ledgerhq/native-ui";
import styled from "styled-components/native";

const Panel = styled(Flex)<ThemeProps>`
  width: 100%;
  border-radius: 8px;
  border-width: 1px;
  border-color: ${({ theme }) => theme.colors.neutral.c40};
  padding: 12px;
  row-gap: 8px;
`;

/** The mock server UI, signed into the session when a token is given. */
const sessionUiUrl = (url: string, token: string) => {
  const base = url.trim().replace(/\/+$/, "");
  return token.trim() ? `${base}/#token=${token.trim()}` : base;
};

/**
 * Whether the app uses real devices or the devices of a mock server session,
 * and which session. Devices are added to a session from the mock server UI,
 * opened with the link shown.
 */
export const MockServerSessionPanel: React.FC = () => {
  const { session, selectSession, turnOff } = useMockServer();
  const isOn = session.status !== "off";
  const [url, setUrl] = useState(isOn ? session.url : DEFAULT_MOCK_SERVER_URL);
  const [token, setToken] = useState("");

  useEffect(() => {
    if (session.status === "off") return;
    setUrl(session.url);
    if (session.status === "ready") setToken(session.token);
  }, [session]);

  const status =
    session.status === "off"
      ? "The app uses Bluetooth and USB devices."
      : session.status === "ready"
        ? "Session ready"
        : session.status === "connecting"
          ? "Connecting…"
          : `Unavailable: ${session.error}`;

  return (
    <Panel>
      <Flex flexDirection="row" alignItems="center" columnGap={8}>
        <Flex flex={1}>
          <Text>Use the mock server</Text>
          <Text variant="small" color="neutral.c70">
            {status}
          </Text>
        </Flex>
        <Switch
          testID="input-switch_mock-server"
          value={isOn}
          onValueChange={on => (on ? selectSession(url, token) : turnOff())}
        />
      </Flex>
      {isOn && (
        <>
          <BaseInput
            testID="mock-server-url-input"
            value={url}
            onChange={setUrl}
            placeholder="Mock server URL"
            autoCapitalize="none"
            autoCorrect={false}
          />
          <BaseInput
            testID="mock-server-token-input"
            value={token}
            onChange={setToken}
            placeholder="Session token, or empty for a new session"
            autoCapitalize="none"
            autoCorrect={false}
          />
          <Flex flexDirection="row" flexWrap="wrap" columnGap={8} rowGap={8}>
            <Button
              type="color"
              size="small"
              onPress={() => selectSession(url, token)}>
              Use this session
            </Button>
            <Button
              type="shade"
              size="small"
              onPress={() => void Linking.openURL(sessionUiUrl(url, token))}>
              Open in browser
            </Button>
            <Button
              type="shade"
              size="small"
              onPress={() => selectSession(url)}>
              New session
            </Button>
          </Flex>
          {session.status === "ready" ? (
            <Text variant="small" color="neutral.c70" selectable>
              Add devices from the mock server UI:{"\n"}
              {session.url}/#token={session.token}
            </Text>
          ) : null}
        </>
      )}
    </Panel>
  );
};
