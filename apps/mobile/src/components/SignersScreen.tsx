import React, { useCallback, useMemo, useRef, useState } from "react";
import { Keyboard, ScrollView } from "react-native";
import {
  SessionDeviceScreen,
  useIsMockServerSession,
} from "_components/SessionDeviceScreen";
import { SignerMethodForm } from "_components/SignerMethodForm";
import { useDmk } from "_providers/dmkProvider";
import { useSession } from "_providers/sessionProvider";
import { getOriginToken } from "_services/originToken";
import { reportRuntimeError } from "_services/runtimeErrors";
import {
  buildContextModule,
  type KitContext,
  type MethodValues,
  SIGNER_KITS,
  type SignerMethod,
} from "_services/signers";
import {
  bufferToHexaString,
  DeviceActionStatus,
  type DeviceManagementKit,
} from "@ledgerhq/device-management-kit";
import {
  Box,
  Button,
  MenuList,
  MenuListItem,
  Spinner,
  Text,
} from "@ledgerhq/lumen-ui-rnative";
import { useFocusEffect } from "@react-navigation/native";
import { type Subscription } from "rxjs";
// eslint-disable-next-line no-restricted-imports -- React Native provides a util.inspect polyfill.
import { inspect } from "util";

type BuiltKit =
  | { title: string; methods: SignerMethod[] }
  | { title: string; error: string };

const Container: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Box lx={{ flex: 1, padding: "s16" }}>{children}</Box>
);

// Outside the scroll view, so it stays on screen.
const BackButton: React.FC<{ onPress: () => void }> = ({ onPress }) => (
  <Button
    appearance="gray"
    size="sm"
    testID="CTA_back"
    onPress={onPress}
    lx={{ alignSelf: "flex-start", marginBottom: "s12" }}>
    Back
  </Button>
);

const describe = (error: unknown) =>
  error instanceof Error ? `${error.name}: ${error.message}` : String(error);

// As the desktop sample renders outputs, plus bigint, which JSON lacks.
const outputReplacer = (_key: string, value: unknown): unknown => {
  if (value instanceof Uint8Array) return bufferToHexaString(value);
  if (typeof value === "bigint") return value.toString();
  return value;
};

/** Builds every kit, with the origin token the app was launched with, if any. */
const useBuiltKits = (
  dmk: DeviceManagementKit,
  sessionId: string,
): BuiltKit[] => {
  const originToken = getOriginToken();

  return useMemo(() => {
    const context: KitContext = {
      dmk,
      sessionId,
      originToken,
      contextModule: chain => buildContextModule(dmk, chain, originToken),
    };
    return SIGNER_KITS.map(kit => {
      try {
        return { title: kit.title, methods: kit.build(context) };
      } catch (error) {
        reportRuntimeError(`kit-build[${kit.title}]`, error);
        return { title: kit.title, error: describe(error) };
      }
    });
  }, [dmk, sessionId, originToken]);
};

const kitsStatus = (kits: BuiltKit[]) => {
  const built = kits.filter(kit => "methods" in kit).map(kit => kit.title);
  const failed = kits.flatMap(kit =>
    "error" in kit ? [`${kit.title} (${kit.error})`] : [],
  );
  return [
    `Built: ${built.join(", ")}`,
    ...(failed.length ? [`Failed: ${failed.join(", ")}`] : []),
  ].join("\n");
};

const MethodView: React.FC<{
  method: SignerMethod;
  onBack: () => void;
}> = ({ method, onBack }) => {
  const [values, setValues] = useState<MethodValues>(method.initialValues);
  const [output, setOutput] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const subscription = useRef<Subscription>(undefined);
  const cancelAction = useRef<(() => void) | undefined>(undefined);
  const hasDeviceScreen = useIsMockServerSession();

  // Leaving a running action pending would keep the device busy for the next.
  const stopAction = useCallback(() => {
    subscription.current?.unsubscribe();
    cancelAction.current?.();
    cancelAction.current = undefined;
  }, []);

  // The tab stays mounted when it's left, so a blur stops the action too.
  useFocusEffect(
    useCallback(
      () => () => {
        stopAction();
        setIsRunning(false);
      },
      [stopAction],
    ),
  );

  const send = () => {
    Keyboard.dismiss();
    stopAction();
    setOutput("");
    setIsRunning(true);
    try {
      const { observable, cancel } = method.run(values);
      cancelAction.current = cancel;
      subscription.current = observable.subscribe({
        next: state => {
          const { status } = state as { status: DeviceActionStatus };
          setOutput(
            status === DeviceActionStatus.Error
              ? inspect((state as { error: unknown }).error, { depth: null })
              : JSON.stringify(state, outputReplacer, 2),
          );
        },
        error: (error: unknown) => {
          setOutput(inspect(error, { depth: null }));
          setIsRunning(false);
        },
        complete: () => setIsRunning(false),
      });
    } catch (error) {
      setOutput(inspect(error, { depth: null }));
      setIsRunning(false);
    }
  };

  return (
    <>
      <BackButton onPress={onBack} />
      {/* Send works at once while the keyboard is up, rather than only closing it. */}
      <ScrollView
        contentContainerStyle={{ rowGap: 12 }}
        keyboardShouldPersistTaps="handled">
        <Text typography="heading5SemiBold" lx={{ color: "base" }}>
          {method.title}
        </Text>
        <Text typography="body2" lx={{ color: "muted" }}>
          {method.description}
        </Text>
        <SignerMethodForm
          values={values}
          onChange={(key, value) =>
            setValues(current => ({ ...current, [key]: value }))
          }
        />
        <Button
          appearance="accent"
          isFull
          testID="CTA_send-device-action"
          disabled={isRunning}
          onPress={send}>
          Send
        </Button>
        {isRunning && <Spinner lx={{ alignSelf: "center" }} />}
        {isRunning && hasDeviceScreen && <SessionDeviceScreen />}
        {output !== "" && (
          <Text
            testID="box_device-commands-responses"
            typography="body3"
            lx={{ color: "base" }}
            selectable>
            {output}
          </Text>
        )}
      </ScrollView>
    </>
  );
};

/**
 * Every SDK kit, built when the tab opens, with one entry per method. The
 * screens use the desktop sample's testIDs.
 */
export const SignersScreen: React.FC = () => {
  const dmk = useDmk();
  const { sessionId } = useSession();
  const kits = useBuiltKits(dmk, sessionId);
  const [kitTitle, setKitTitle] = useState<string>();
  const [methodIndex, setMethodIndex] = useState<number>();

  const kit = kits.find(({ title }) => title === kitTitle);
  const methods = kit && "methods" in kit ? kit.methods : undefined;
  const selectedMethod =
    methods && methodIndex !== undefined ? methods[methodIndex] : undefined;

  if (selectedMethod) {
    return (
      <Container>
        <MethodView
          key={`${kitTitle}#${methodIndex}`}
          method={selectedMethod}
          onBack={() => setMethodIndex(undefined)}
        />
      </Container>
    );
  }

  if (methods) {
    return (
      <Container>
        <BackButton onPress={() => setKitTitle(undefined)} />
        <ScrollView contentContainerStyle={{ rowGap: 12 }}>
          <Text typography="heading5SemiBold" lx={{ color: "base" }}>
            {kitTitle}
          </Text>
          {methods.length === 0 && (
            <Text typography="body2" lx={{ color: "muted" }}>
              No method is supported on this device.
            </Text>
          )}
          <MenuList>
            {methods.map(({ title }, index) => (
              <MenuListItem
                key={title}
                label={title}
                testID={`CTA_command-${title}`}
                onPress={() => setMethodIndex(index)}
              />
            ))}
          </MenuList>
        </ScrollView>
      </Container>
    );
  }

  return (
    <Container>
      <ScrollView contentContainerStyle={{ rowGap: 12 }}>
        <Text
          testID="text_signer-kits-status"
          typography="body3"
          lx={{ color: "muted" }}>
          {kitsStatus(kits)}
        </Text>
        <MenuList>
          {kits.map(({ title }) => (
            <MenuListItem
              key={title}
              label={title}
              testID={`CTA_command-${title}`}
              onPress={() => setKitTitle(title)}
            />
          ))}
        </MenuList>
      </ScrollView>
    </Container>
  );
};
