import {
  DeviceActionStatus,
  type GetOsVersionResponse,
  type InstalledApp,
  OnboardingState,
  SeedWordCount,
  UnknownDAError,
  UserInteractionRequired,
} from "@ledgerhq/device-management-kit";
import { type Either, Left, Right } from "purify-ts";
import { assign, createMachine } from "xstate";

import { makeDeviceActionInternalApiMock } from "@api/device-action/__test-utils__/makeInternalApi";
import { testDeviceActionStates } from "@api/device-action/__test-utils__/testDeviceActionStates";
import { GetDeprecatedAppsDeviceAction } from "@api/device-action/OsUpdate/PreChecks/GetDeprecatedAppsDeviceAction";
import { GetDeprecatedAppsError } from "@api/device-action/OsUpdate/PreChecks/GetDeprecatedAppsDeviceActionErrors";
import { getDeprecatedApps } from "@api/device-action/OsUpdate/PreChecks/Substeps/GetDeprecatedApps";
import {
  type GetDeprecatedAppsDAError,
  type GetDeprecatedAppsDAOutput,
  type GetDeprecatedAppsDAState,
  GetDeprecatedAppsSteps,
} from "@api/device-action/OsUpdate/PreChecks/types";
import { GetOsVersionError } from "@api/device-action/OsUpdate/Shared/OsUpdateDeviceActionErrors";
import { getOsVersion } from "@api/device-action/OsUpdate/Shared/Substeps/GetOsVersion";
import { goToDashboard } from "@api/device-action/OsUpdate/Shared/Substeps/GoToDashboard";
import { listInstalledApps } from "@api/device-action/OsUpdate/Shared/Substeps/ListInstalledApps";
import { waitForAppAndVersion } from "@api/device-action/OsUpdate/Shared/Substeps/WaitForAppAndVersion";

vi.mock("@api/device-action/OsUpdate/Shared/Substeps/WaitForAppAndVersion");
vi.mock("@api/device-action/OsUpdate/Shared/Substeps/GoToDashboard");
vi.mock("@api/device-action/OsUpdate/Shared/Substeps/GetOsVersion");
vi.mock("@api/device-action/OsUpdate/Shared/Substeps/ListInstalledApps");
vi.mock("@api/device-action/OsUpdate/PreChecks/Substeps/GetDeprecatedApps");

const pendingState = (
  step: GetDeprecatedAppsSteps,
): GetDeprecatedAppsDAState => ({
  status: DeviceActionStatus.Pending,
  intermediateValue: {
    requiredUserInteraction: UserInteractionRequired.None,
    step,
  },
});

const completedState = (
  output: GetDeprecatedAppsDAOutput,
): GetDeprecatedAppsDAState => ({
  status: DeviceActionStatus.Completed,
  output,
});

const errorState = (
  error: GetDeprecatedAppsDAError,
): GetDeprecatedAppsDAState => ({
  status: DeviceActionStatus.Error,
  error,
});

const createMockActorMachineFromOutput = (
  output: () => Either<unknown, unknown>,
) =>
  createMachine({
    initial: "ready",
    states: {
      ready: {
        after: { 0: "done" },
        entry: assign({
          intermediateValue: () => ({
            requiredUserInteraction: UserInteractionRequired.None,
          }),
        }),
      },
      done: { type: "final" },
    },
    output,
  });

const createMockActorMachine = (output: Either<unknown, unknown>) =>
  createMockActorMachineFromOutput(() => output);

describe("GetDeprecatedAppsDeviceAction", () => {
  const getOsVersionResponse = {
    isBootloader: false,
    isOsu: false,
    targetId: 0x33200004,
    seTargetId: 0x33200004,
    mcuTargetId: undefined,
    seVersion: "1.3.0",
    seFlags: new Uint8Array([0xe6, 0x00, 0x00, 0x00]),
    mcuSephVersion: "5.24",
    mcuBootloaderVersion: "0.48",
    hwVersion: "00",
    langId: 0,
    recoverState: undefined,
    secureElementFlags: {
      isPinValidated: true,
      hasMcuSerialNumber: true,
      hasValidCertificate: true,
      isCustomAuthorityConnectionAllowed: false,
      isSecureConnectionAllowed: false,
      isOnboarded: true,
      isMcuCodeSigned: true,
      isInRecoveryMode: false,
      hasEndorsementCertificateInSlot1: false,
      hasEndorsementCertificateInSlot2: false,
      numberOfWords: SeedWordCount.TwentyFour,
      currentWordIndex: 0,
      onboardingState: OnboardingState.Unknown,
    },
  } satisfies GetOsVersionResponse;

  const targetOsVersion = "1.5.0";
  const installedApp = { name: "Bitcoin", hash: "btc-hash" } as InstalledApp;
  const installedAppName = "Bitcoin";

  beforeEach(() => {
    vi.resetAllMocks();
  });

  const setupWaitForAppAndVersion = (appName = "BOLOS") =>
    vi.mocked(waitForAppAndVersion).mockReturnValue(
      createMockActorMachine(
        Right({
          name: appName,
          version: "1.0.0",
        }),
      ) as unknown as ReturnType<typeof waitForAppAndVersion>,
    );

  const setupWaitForAppAndVersionSequence = (appNames: string[]) => {
    const remainingAppNames = [...appNames];
    vi.mocked(waitForAppAndVersion).mockReturnValue(
      createMockActorMachineFromOutput(() =>
        Right({
          name: remainingAppNames.shift() ?? "BOLOS",
          version: "1.0.0",
        }),
      ) as unknown as ReturnType<typeof waitForAppAndVersion>,
    );
  };

  const setupGoToDashboard = (
    output: Either<unknown, unknown> = Right(undefined),
  ) =>
    vi
      .mocked(goToDashboard)
      .mockReturnValue(
        createMockActorMachine(output) as unknown as ReturnType<
          typeof goToDashboard
        >,
      );

  const setupGetOsVersion = (
    result: Either<unknown, GetOsVersionResponse> = Right(getOsVersionResponse),
  ) =>
    vi
      .mocked(getOsVersion)
      .mockReturnValue(
        () =>
          Promise.resolve(result) as ReturnType<
            ReturnType<typeof getOsVersion>
          >,
      );

  const setupListInstalledApps = (
    output: Either<unknown, unknown> = Right({
      installedApps: [installedApp, { ...installedApp, name: "" }],
    }),
  ) =>
    vi
      .mocked(listInstalledApps)
      .mockReturnValue(
        createMockActorMachine(output) as unknown as ReturnType<
          typeof listInstalledApps
        >,
      );

  const setupGetDeprecatedApps = (
    result: Either<unknown, string[]> = Right([installedAppName]),
  ) => {
    const handler = vi.fn(() => Promise.resolve(result));
    vi.mocked(getDeprecatedApps).mockReturnValue(
      handler as unknown as ReturnType<typeof getDeprecatedApps>,
    );
    return handler;
  };

  const makeDeviceAction = () =>
    new GetDeprecatedAppsDeviceAction({
      input: {
        unlockTimeout: 30_000,
        targetOsVersion,
      },
    });

  describe("Success", () => {
    it("Should return the deprecated apps when the device is already on dashboard", () =>
      new Promise<void>((resolve, reject) => {
        setupWaitForAppAndVersion();
        setupGetOsVersion();
        setupListInstalledApps();
        const getDeprecatedAppsHandler = setupGetDeprecatedApps();

        const expectedStates: GetDeprecatedAppsDAState[] = [
          pendingState(GetDeprecatedAppsSteps.WaitForAppAndVersion),
          pendingState(GetDeprecatedAppsSteps.WaitForAppAndVersion),
          pendingState(GetDeprecatedAppsSteps.GetOsVersion),
          pendingState(GetDeprecatedAppsSteps.ListInstalledApps),
          pendingState(GetDeprecatedAppsSteps.ListInstalledApps),
          pendingState(GetDeprecatedAppsSteps.GetDeprecatedApps),
          completedState([installedAppName]),
        ];

        testDeviceActionStates(
          makeDeviceAction(),
          expectedStates,
          makeDeviceActionInternalApiMock(),
          {
            onDone: () => {
              expect(getDeprecatedAppsHandler).toHaveBeenCalledWith(
                expect.objectContaining({
                  input: {
                    getOsVersionResponse,
                    targetOsVersion,
                    installedApps: [installedAppName],
                  },
                }),
              );
              resolve();
            },
            onError: reject,
          },
        );
      }));

    it("Should go to dashboard and wait for app and version again when an app is open", () =>
      new Promise<void>((resolve, reject) => {
        setupWaitForAppAndVersionSequence(["Bitcoin", "BOLOS"]);
        setupGoToDashboard();
        setupGetOsVersion();
        setupListInstalledApps();
        setupGetDeprecatedApps();

        const expectedStates: GetDeprecatedAppsDAState[] = [
          pendingState(GetDeprecatedAppsSteps.WaitForAppAndVersion),
          pendingState(GetDeprecatedAppsSteps.WaitForAppAndVersion),
          pendingState(GetDeprecatedAppsSteps.GoToDashboard),
          pendingState(GetDeprecatedAppsSteps.GoToDashboard),
          pendingState(GetDeprecatedAppsSteps.WaitForAppAndVersion),
          pendingState(GetDeprecatedAppsSteps.WaitForAppAndVersion),
          pendingState(GetDeprecatedAppsSteps.GetOsVersion),
          pendingState(GetDeprecatedAppsSteps.ListInstalledApps),
          pendingState(GetDeprecatedAppsSteps.ListInstalledApps),
          pendingState(GetDeprecatedAppsSteps.GetDeprecatedApps),
          completedState([installedAppName]),
        ];

        testDeviceActionStates(
          makeDeviceAction(),
          expectedStates,
          makeDeviceActionInternalApiMock(),
          { onDone: resolve, onError: reject },
        );
      }));

    it.each([
      {
        title: "the device is not onboarded",
        osVersionResponse: {
          ...getOsVersionResponse,
          secureElementFlags: {
            ...getOsVersionResponse.secureElementFlags,
            isOnboarded: false,
          },
        },
      },
      {
        title: "the device is in OSU mode",
        osVersionResponse: { ...getOsVersionResponse, isOsu: true },
      },
      {
        title: "the device is in bootloader mode",
        osVersionResponse: { ...getOsVersionResponse, isBootloader: true },
      },
    ])(
      "Should return no deprecated app without listing installed apps when $title",
      ({ osVersionResponse }) =>
        new Promise<void>((resolve, reject) => {
          setupWaitForAppAndVersion();
          setupGetOsVersion(Right(osVersionResponse));

          const expectedStates: GetDeprecatedAppsDAState[] = [
            pendingState(GetDeprecatedAppsSteps.WaitForAppAndVersion),
            pendingState(GetDeprecatedAppsSteps.WaitForAppAndVersion),
            pendingState(GetDeprecatedAppsSteps.GetOsVersion),
            completedState([]),
          ];

          testDeviceActionStates(
            makeDeviceAction(),
            expectedStates,
            makeDeviceActionInternalApiMock(),
            { onDone: resolve, onError: reject },
          );
        }),
    );

    it("Should return no deprecated app without fetching the catalog when no app is installed", () =>
      new Promise<void>((resolve, reject) => {
        setupWaitForAppAndVersion();
        setupGetOsVersion();
        setupListInstalledApps(Right({ installedApps: [] }));
        const getDeprecatedAppsHandler = setupGetDeprecatedApps();

        const expectedStates: GetDeprecatedAppsDAState[] = [
          pendingState(GetDeprecatedAppsSteps.WaitForAppAndVersion),
          pendingState(GetDeprecatedAppsSteps.WaitForAppAndVersion),
          pendingState(GetDeprecatedAppsSteps.GetOsVersion),
          pendingState(GetDeprecatedAppsSteps.ListInstalledApps),
          pendingState(GetDeprecatedAppsSteps.ListInstalledApps),
          completedState([]),
        ];

        testDeviceActionStates(
          makeDeviceAction(),
          expectedStates,
          makeDeviceActionInternalApiMock(),
          {
            onDone: () => {
              expect(getDeprecatedAppsHandler).not.toHaveBeenCalled();
              resolve();
            },
            onError: reject,
          },
        );
      }));
  });

  describe("Error", () => {
    it("Should go to Error when waitForAppAndVersion returns Left", () =>
      new Promise<void>((resolve, reject) => {
        const error = new UnknownDAError("waitForAppAndVersion failed");
        vi.mocked(waitForAppAndVersion).mockReturnValue(
          createMockActorMachine(Left(error)) as unknown as ReturnType<
            typeof waitForAppAndVersion
          >,
        );

        const expectedStates: GetDeprecatedAppsDAState[] = [
          pendingState(GetDeprecatedAppsSteps.WaitForAppAndVersion),
          pendingState(GetDeprecatedAppsSteps.WaitForAppAndVersion),
          errorState(error),
        ];

        testDeviceActionStates(
          makeDeviceAction(),
          expectedStates,
          makeDeviceActionInternalApiMock(),
          { onDone: resolve, onError: reject },
        );
      }));

    it("Should go to Error when goToDashboard returns Left", () =>
      new Promise<void>((resolve, reject) => {
        setupWaitForAppAndVersion("Bitcoin");
        const error = new UnknownDAError("goToDashboard failed");
        setupGoToDashboard(Left(error));

        const expectedStates: GetDeprecatedAppsDAState[] = [
          pendingState(GetDeprecatedAppsSteps.WaitForAppAndVersion),
          pendingState(GetDeprecatedAppsSteps.WaitForAppAndVersion),
          pendingState(GetDeprecatedAppsSteps.GoToDashboard),
          pendingState(GetDeprecatedAppsSteps.GoToDashboard),
          errorState(error),
        ];

        testDeviceActionStates(
          makeDeviceAction(),
          expectedStates,
          makeDeviceActionInternalApiMock(),
          { onDone: resolve, onError: reject },
        );
      }));

    it("Should go to Error when getOsVersion returns Left", () =>
      new Promise<void>((resolve, reject) => {
        setupWaitForAppAndVersion();
        const error = new GetOsVersionError(new Error("command failed"));
        setupGetOsVersion(Left(error));

        const expectedStates: GetDeprecatedAppsDAState[] = [
          pendingState(GetDeprecatedAppsSteps.WaitForAppAndVersion),
          pendingState(GetDeprecatedAppsSteps.WaitForAppAndVersion),
          pendingState(GetDeprecatedAppsSteps.GetOsVersion),
          errorState(error),
        ];

        testDeviceActionStates(
          makeDeviceAction(),
          expectedStates,
          makeDeviceActionInternalApiMock(),
          { onDone: resolve, onError: reject },
        );
      }));

    it("Should go to Error when listInstalledApps returns Left", () =>
      new Promise<void>((resolve, reject) => {
        setupWaitForAppAndVersion();
        setupGetOsVersion();
        const error = new UnknownDAError("listInstalledApps failed");
        setupListInstalledApps(Left(error));

        const expectedStates: GetDeprecatedAppsDAState[] = [
          pendingState(GetDeprecatedAppsSteps.WaitForAppAndVersion),
          pendingState(GetDeprecatedAppsSteps.WaitForAppAndVersion),
          pendingState(GetDeprecatedAppsSteps.GetOsVersion),
          pendingState(GetDeprecatedAppsSteps.ListInstalledApps),
          pendingState(GetDeprecatedAppsSteps.ListInstalledApps),
          errorState(error),
        ];

        testDeviceActionStates(
          makeDeviceAction(),
          expectedStates,
          makeDeviceActionInternalApiMock(),
          { onDone: resolve, onError: reject },
        );
      }));

    it("Should go to Error when getDeprecatedApps returns Left", () =>
      new Promise<void>((resolve, reject) => {
        setupWaitForAppAndVersion();
        setupGetOsVersion();
        setupListInstalledApps();
        const error = new GetDeprecatedAppsError(new Error("catalog failed"));
        setupGetDeprecatedApps(Left(error));

        const expectedStates: GetDeprecatedAppsDAState[] = [
          pendingState(GetDeprecatedAppsSteps.WaitForAppAndVersion),
          pendingState(GetDeprecatedAppsSteps.WaitForAppAndVersion),
          pendingState(GetDeprecatedAppsSteps.GetOsVersion),
          pendingState(GetDeprecatedAppsSteps.ListInstalledApps),
          pendingState(GetDeprecatedAppsSteps.ListInstalledApps),
          pendingState(GetDeprecatedAppsSteps.GetDeprecatedApps),
          errorState(error),
        ];

        testDeviceActionStates(
          makeDeviceAction(),
          expectedStates,
          makeDeviceActionInternalApiMock(),
          { onDone: resolve, onError: reject },
        );
      }));
  });
});
