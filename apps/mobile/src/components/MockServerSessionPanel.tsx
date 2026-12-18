import React, { useEffect, useState } from "react";
import { Linking } from "react-native";
import {
  DEFAULT_MOCK_SERVER_URL,
  useMockServer,
} from "_providers/mockServerProvider";
import {
  Box,
  Button,
  ListItem,
  ListItemContent,
  ListItemDescription,
  ListItemTitle,
  ListItemTrailing,
  Switch,
  Text,
  TextInput,
} from "@ledgerhq/lumen-ui-rnative";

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
    <Box
      lx={{
        borderRadius: "md",
        borderWidth: "s1",
        borderColor: "muted",
        padding: "s12",
        rowGap: "s8",
      }}>
      <ListItem>
        <ListItemContent>
          <ListItemTitle>Use the mock server</ListItemTitle>
          <ListItemDescription>{status}</ListItemDescription>
        </ListItemContent>
        <ListItemTrailing>
          <Switch
            testID="input-switch_mock-server"
            checked={isOn}
            onCheckedChange={on => (on ? selectSession(url, token) : turnOff())}
          />
        </ListItemTrailing>
      </ListItem>
      {isOn && (
        <>
          <TextInput
            testID="mock-server-url-input"
            value={url}
            onChangeText={setUrl}
            label="Mock server URL"
            autoCapitalize="none"
            autoCorrect={false}
          />
          <TextInput
            testID="mock-server-token-input"
            value={token}
            onChangeText={setToken}
            label="Session token"
            helperText="Empty for a new session."
            autoCapitalize="none"
            autoCorrect={false}
          />
          <Box
            lx={{
              flexDirection: "row",
              flexWrap: "wrap",
              columnGap: "s8",
              rowGap: "s8",
            }}>
            <Button
              appearance="accent"
              size="sm"
              onPress={() => selectSession(url, token)}>
              Use this session
            </Button>
            <Button
              appearance="gray"
              size="sm"
              onPress={() => void Linking.openURL(sessionUiUrl(url, token))}>
              Open in browser
            </Button>
            <Button
              appearance="gray"
              size="sm"
              onPress={() => selectSession(url)}>
              New session
            </Button>
          </Box>
          {session.status === "ready" ? (
            <Text typography="body3" lx={{ color: "muted" }} selectable>
              Add devices from the mock server UI:{"\n"}
              {session.url}/#token={session.token}
            </Text>
          ) : null}
        </>
      )}
    </Box>
  );
};
