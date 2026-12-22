import {
  DeviceActionStatus,
  DeviceModelId,
  OutOfMemoryDAError,
  RefusedByUserDAError,
  type TransportDeviceModel,
  UnknownDAError,
  UserInteractionRequired,
} from "@ledgerhq/device-management-kit";
import { type Either, Left, Right } from "purify-ts";
import { assign, createMachine } from "xstate";

import { isMasterConsentSupported } from "@api/command/OsUpdate/Restore/RequestMasterConsentCommand";
import { makeDeviceActionInternalApiMock } from "@api/device-action/__test-utils__/makeInternalApi";
import { testDeviceActionStates } from "@api/device-action/__test-utils__/testDeviceActionStates";
import { type Backup } from "@api/device-action/OsUpdate/Backup/types";
import { RestoreBackupDeviceAction } from "@api/device-action/OsUpdate/Restore/RestoreBackup/RestoreBackupDeviceAction";
import {
  GetIsOnboardedError,
  RequestMasterConsentError,
} from "@api/device-action/OsUpdate/Restore/RestoreBackup/RestoreBackupDeviceActionErrors";
import { getIsOnboarded } from "@api/device-action/OsUpdate/Restore/RestoreBackup/Substeps/GetIsOnboarded";
import { installLanguagePackage } from "@api/device-action/OsUpdate/Restore/RestoreBackup/Substeps/InstallLanguagePackage";
import { installOrUpdateApps } from "@api/device-action/OsUpdate/Restore/RestoreBackup/Substeps/InstallOrUpdateApps";
import { requestMasterConsent } from "@api/device-action/OsUpdate/Restore/RestoreBackup/Substeps/RequestMasterConsent";
import { restoreAppsStorage } from "@api/device-action/OsUpdate/Restore/RestoreBackup/Substeps/RestoreAppsStorage";
import { uploadCustomLockScreenDevice } from "@api/device-action/OsUpdate/Restore/RestoreBackup/Substeps/UploadCustomLockScreen";
import {
  RequestMasterConsentResult,
  type RestoreBackupDAError,
  type RestoreBackupDAOutput,
  type RestoreBackupDARequiredInteraction,
  type RestoreBackupDAState,
  RestoreBackupStatus,
  RestoreBackupSteps,
} from "@api/device-action/OsUpdate/Restore/RestoreBackup/types";
import { goToDashboard } from "@api/device-action/OsUpdate/Shared/Substeps/GoToDashboard";
import { waitForAppAndVersion } from "@api/device-action/OsUpdate/Shared/Substeps/WaitForAppAndVersion";

vi.mock(
  "@api/command/OsUpdate/Restore/RequestMasterConsentCommand",
  async (importOriginal) => ({
    ...(await importOriginal<
      typeof import("@api/command/OsUpdate/Restore/RequestMasterConsentCommand")
    >()),
    isMasterConsentSupported: vi.fn(),
  }),
);
vi.mock("@api/device-action/OsUpdate/Shared/Substeps/WaitForAppAndVersion");
vi.mock("@api/device-action/OsUpdate/Shared/Substeps/GoToDashboard");
vi.mock(
  "@api/device-action/OsUpdate/Restore/RestoreBackup/Substeps/GetIsOnboarded",
);
vi.mock(
  "@api/device-action/OsUpdate/Restore/RestoreBackup/Substeps/RequestMasterConsent",
);
vi.mock(
  "@api/device-action/OsUpdate/Restore/RestoreBackup/Substeps/InstallLanguagePackage",
);
vi.mock(
  "@api/device-action/OsUpdate/Restore/RestoreBackup/Substeps/InstallOrUpdateApps",
);
vi.mock(
  "@api/device-action/OsUpdate/Restore/RestoreBackup/Substeps/RestoreAppsStorage",
);
vi.mock(
  "@api/device-action/OsUpdate/Restore/RestoreBackup/Substeps/UploadCustomLockScreen",
);

// ─── State builders ───────────────────────────────────────────────────────────

const pendingState = (
  step: RestoreBackupSteps,
  requiredUserInteraction: RestoreBackupDARequiredInteraction = UserInteractionRequired.None,
): RestoreBackupDAState => ({
  status: DeviceActionStatus.Pending,
  intermediateValue: {
    requiredUserInteraction,
    step,
  },
});

const completedState = (
  output: RestoreBackupDAOutput,
): RestoreBackupDAState => ({
  status: DeviceActionStatus.Completed,
  output,
});

const errorState = (error: RestoreBackupDAError): RestoreBackupDAState => ({
  status: DeviceActionStatus.Error,
  error,
});

// ─── Mock actor factory ───────────────────────────────────────────────────────
//
// Creates a minimal XState machine that immediately completes (after 0 ms) with
// the given Either output. The machine exposes the `intermediateValue` shape
// required by the parent's `onSnapshot` handler.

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

// Same as above, but the actor goes through one state per given required user
// interaction before completing, so that each interaction is surfaced to the
// parent through a snapshot.
const createMockActorMachineWithInteractions = (
  interactions: UserInteractionRequired[],
  output: Either<unknown, unknown>,
) =>
  createMachine({
    initial: "interaction0",
    states: {
      ...Object.fromEntries(
        interactions.map((requiredUserInteraction, index) => [
          `interaction${index}`,
          {
            after: {
              0:
                index + 1 < interactions.length
                  ? `interaction${index + 1}`
                  : "done",
            },
            entry: assign({
              intermediateValue: () => ({ requiredUserInteraction }),
            }),
          },
        ]),
      ),
      done: { type: "final" },
    },
    output: () => output,
  });

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const makeBackup = (overrides: Partial<Backup> = {}): Backup => ({
  languageId: undefined,
  installedApps: [],
  clsHexImage: undefined,
  createdAt: new Date(),
  ...overrides,
});

// ─── Tests ────────────────────────────────────────────────────────────────────

describe("RestoreBackupDeviceAction", () => {
  const { getDeviceModel: getDeviceModelMock } =
    makeDeviceActionInternalApiMock();

  beforeEach(() => {
    vi.resetAllMocks();
    // The device model is read when the state machine is created
    setupDeviceModel(DeviceModelId.NANO_X);
  });

  // ─── Setup helpers ──────────────────────────────────────────────────────────

  const setupWaitForAppAndVersion = (appName = "BOLOS") =>
    vi
      .mocked(waitForAppAndVersion)
      .mockReturnValue(
        createMockActorMachine(
          Right({ name: appName, version: "1.0.0" }),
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

  const setupGetIsOnboarded = (
    result: Either<unknown, { isDeviceOnboarded: boolean }> = Right({
      isDeviceOnboarded: true,
    }),
  ) =>
    vi
      .mocked(getIsOnboarded)
      .mockReturnValue(
        () =>
          Promise.resolve(result) as ReturnType<
            ReturnType<typeof getIsOnboarded>
          >,
      );

  const setupRequestMasterConsent = (
    result: Either<unknown, RequestMasterConsentResult> = Right(
      RequestMasterConsentResult.GRANTED,
    ),
  ) =>
    vi
      .mocked(requestMasterConsent)
      .mockReturnValue(
        () =>
          Promise.resolve(result) as ReturnType<
            ReturnType<typeof requestMasterConsent>
          >,
      );

  const setupInstallLanguagePackage = (
    output: Either<unknown, unknown> = Right(undefined),
  ) =>
    vi
      .mocked(installLanguagePackage)
      .mockReturnValue(
        createMockActorMachine(output) as unknown as ReturnType<
          typeof installLanguagePackage
        >,
      );

  const setupInstallOrUpdateApps = (
    output: Either<unknown, unknown> = Right({
      successfullyInstalled: [],
      alreadyInstalled: [],
      missingApplications: [],
    }),
  ) =>
    vi
      .mocked(installOrUpdateApps)
      .mockReturnValue(
        createMockActorMachine(output) as unknown as ReturnType<
          typeof installOrUpdateApps
        >,
      );

  const appsStorageOutput = (
    appsStorageResults: { appName: string; restoredAppStorage: boolean }[],
    isOutOfMemory = false,
  ) => Right({ appsStorageResults, isOutOfMemory });

  const setupRestoreAppsStorage = (
    output: Either<unknown, unknown> = appsStorageOutput([]),
  ) =>
    vi
      .mocked(restoreAppsStorage)
      .mockReturnValue(
        createMockActorMachine(output) as unknown as ReturnType<
          typeof restoreAppsStorage
        >,
      );

  const setupUploadCustomLockScreen = (
    output: Either<unknown, unknown> = Right(undefined),
  ) =>
    vi
      .mocked(uploadCustomLockScreenDevice)
      .mockReturnValue(
        createMockActorMachine(output) as unknown as ReturnType<
          typeof uploadCustomLockScreenDevice
        >,
      );

  const setupUploadCustomLockScreenWithInteractions = (
    interactions: UserInteractionRequired[],
  ) =>
    vi
      .mocked(uploadCustomLockScreenDevice)
      .mockReturnValue(
        createMockActorMachineWithInteractions(
          interactions,
          Right(undefined),
        ) as unknown as ReturnType<typeof uploadCustomLockScreenDevice>,
      );

  // Master consent is currently bypassed in production (empty supported list):
  // the consent flow is exercised here by treating touchscreen models as supported.
  const setupDeviceModel = (id: DeviceModelId) => {
    vi.mocked(isMasterConsentSupported).mockReturnValue(
      [DeviceModelId.STAX, DeviceModelId.FLEX, DeviceModelId.APEX].includes(id),
    );
    getDeviceModelMock.mockReturnValue({ id } as TransportDeviceModel);
  };

  const makeDeviceAction = (backup: Backup = makeBackup()) =>
    new RestoreBackupDeviceAction({
      input: { backup, unlockTimeout: 30_000 },
    });

  // ─── Success ────────────────────────────────────────────────────────────────

  describe("Success", () => {
    it("should complete the full restore flow when everything succeeds", () =>
      new Promise<void>((resolve, reject) => {
        setupWaitForAppAndVersion();
        setupGetIsOnboarded();
        setupDeviceModel(DeviceModelId.STAX);
        setupRequestMasterConsent();
        setupInstallLanguagePackage();
        setupInstallOrUpdateApps(
          Right({
            successfullyInstalled: [{ versionName: "App1" }],
            alreadyInstalled: [],
            missingApplications: [],
          }),
        );
        setupRestoreAppsStorage(
          appsStorageOutput([{ appName: "App1", restoredAppStorage: true }]),
        );
        setupUploadCustomLockScreen();

        const backup = makeBackup({
          languageId: 1, // french
          installedApps: [{ appName: "App1", data: "0xaa" }],
          clsHexImage: "0x0102",
        });

        const expectedStates: RestoreBackupDAState[] = [
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          pendingState(RestoreBackupSteps.GetIsOnboarded),
          pendingState(
            RestoreBackupSteps.RequestMasterConsent,
            UserInteractionRequired.GrantConsent,
          ),
          pendingState(RestoreBackupSteps.InstallLanguagePackage),
          pendingState(RestoreBackupSteps.InstallLanguagePackage),
          pendingState(RestoreBackupSteps.InstallOrUpdateApps),
          pendingState(RestoreBackupSteps.InstallOrUpdateApps),
          pendingState(RestoreBackupSteps.RestoreAppsStorage),
          pendingState(RestoreBackupSteps.RestoreAppsStorage),
          pendingState(RestoreBackupSteps.UploadCustomLockScreen),
          pendingState(RestoreBackupSteps.UploadCustomLockScreen),
          completedState({
            restoreStatus: RestoreBackupStatus.FULL,
            restoredLanguage: true,
            restoredCLS: true,
            restoredApps: [
              { appName: "App1", restoredApp: true, restoredAppStorage: true },
            ],
          }),
        ];

        testDeviceActionStates(
          makeDeviceAction(backup),
          expectedStates,
          makeDeviceActionInternalApiMock(),
          { onDone: resolve, onError: reject },
        );
      }));

    it("should go to dashboard and wait for app and version again when an app is open", () =>
      new Promise<void>((resolve, reject) => {
        setupWaitForAppAndVersionSequence(["Bitcoin", "BOLOS"]);
        setupGoToDashboard();
        setupGetIsOnboarded();
        setupDeviceModel(DeviceModelId.NANO_X);

        const expectedStates: RestoreBackupDAState[] = [
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          pendingState(RestoreBackupSteps.GoToDashboard),
          pendingState(RestoreBackupSteps.GoToDashboard),
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          pendingState(RestoreBackupSteps.GetIsOnboarded),
          completedState({
            restoreStatus: RestoreBackupStatus.FULL,
            restoredLanguage: undefined,
            restoredCLS: undefined,
            restoredApps: undefined,
          }),
        ];

        testDeviceActionStates(
          makeDeviceAction(),
          expectedStates,
          makeDeviceActionInternalApiMock(),
          { onDone: resolve, onError: reject },
        );
      }));

    it("should still restore the language pack but skip app/storage/CLS steps when device is not onboarded", () =>
      new Promise<void>((resolve, reject) => {
        setupWaitForAppAndVersion();
        setupGetIsOnboarded(Right({ isDeviceOnboarded: false }));
        setupDeviceModel(DeviceModelId.STAX);
        setupRequestMasterConsent();
        setupInstallLanguagePackage();

        const backup = makeBackup({
          languageId: 1, // french
          installedApps: [{ appName: "App1", data: "0xaa" }],
          clsHexImage: "0x0102",
        });

        const expectedStates: RestoreBackupDAState[] = [
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          pendingState(RestoreBackupSteps.GetIsOnboarded),
          pendingState(
            RestoreBackupSteps.RequestMasterConsent,
            UserInteractionRequired.GrantConsent,
          ),
          pendingState(RestoreBackupSteps.InstallLanguagePackage),
          pendingState(RestoreBackupSteps.InstallLanguagePackage),
          completedState({
            restoreStatus: RestoreBackupStatus.PARTIAL,
            restoredLanguage: true,
            restoredCLS: false,
            restoredApps: [
              {
                appName: "App1",
                restoredApp: false,
                restoredAppStorage: false,
              },
            ],
          }),
        ];

        testDeviceActionStates(
          makeDeviceAction(backup),
          expectedStates,
          makeDeviceActionInternalApiMock(),
          { onDone: resolve, onError: reject },
        );
      }));

    it("should skip RequestMasterConsent when the device does not support the feature", () =>
      new Promise<void>((resolve, reject) => {
        setupWaitForAppAndVersion();
        setupGetIsOnboarded();
        setupDeviceModel(DeviceModelId.NANO_X);
        setupRequestMasterConsent(); // registered but never invoked

        const expectedStates: RestoreBackupDAState[] = [
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          pendingState(RestoreBackupSteps.GetIsOnboarded),
          completedState({
            restoreStatus: RestoreBackupStatus.FULL,
            restoredLanguage: undefined,
            restoredCLS: undefined,
            restoredApps: undefined,
          }),
        ];

        testDeviceActionStates(
          makeDeviceAction(),
          expectedStates,
          makeDeviceActionInternalApiMock(),
          { onDone: resolve, onError: reject },
        );
      }));

    it("should stop and complete immediately when master consent is rejected by the user", () =>
      new Promise<void>((resolve, reject) => {
        setupWaitForAppAndVersion();
        setupGetIsOnboarded();
        setupDeviceModel(DeviceModelId.STAX);
        setupRequestMasterConsent(Right(RequestMasterConsentResult.REJECTED));
        setupInstallLanguagePackage(); // registered but never invoked

        const expectedStates: RestoreBackupDAState[] = [
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          pendingState(RestoreBackupSteps.GetIsOnboarded),
          pendingState(
            RestoreBackupSteps.RequestMasterConsent,
            UserInteractionRequired.GrantConsent,
          ),
          completedState({
            restoreStatus: RestoreBackupStatus.PARTIAL,
            restoredLanguage: undefined,
            restoredCLS: undefined,
            restoredApps: undefined,
          }),
        ];

        testDeviceActionStates(
          makeDeviceAction(),
          expectedStates,
          makeDeviceActionInternalApiMock(),
          { onDone: resolve, onError: reject },
        );
      }));

    it("should only count apps with data as app storages in the master consent", () =>
      new Promise<void>((resolve, reject) => {
        setupWaitForAppAndVersion();
        setupGetIsOnboarded();
        setupDeviceModel(DeviceModelId.STAX);
        const requestMasterConsentHandler = vi
          .fn()
          .mockResolvedValue(Right(RequestMasterConsentResult.REJECTED));
        vi.mocked(requestMasterConsent).mockReturnValue(
          requestMasterConsentHandler,
        );

        const backup = makeBackup({
          installedApps: [
            { appName: "App1", data: "0xaa" },
            { appName: "App2", data: undefined },
            { appName: "App3", data: "0xbb" },
          ],
        });

        const expectedStates: RestoreBackupDAState[] = [
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          pendingState(RestoreBackupSteps.GetIsOnboarded),
          pendingState(
            RestoreBackupSteps.RequestMasterConsent,
            UserInteractionRequired.GrantConsent,
          ),
          completedState({
            restoreStatus: RestoreBackupStatus.PARTIAL,
            restoredLanguage: undefined,
            restoredCLS: undefined,
            restoredApps: [
              {
                appName: "App1",
                restoredApp: false,
                restoredAppStorage: false,
              },
              {
                appName: "App2",
                restoredApp: false,
                restoredAppStorage: undefined,
              },
              {
                appName: "App3",
                restoredApp: false,
                restoredAppStorage: false,
              },
            ],
          }),
        ];

        testDeviceActionStates(
          makeDeviceAction(backup),
          expectedStates,
          makeDeviceActionInternalApiMock(),
          {
            onDone: () => {
              expect(requestMasterConsentHandler).toHaveBeenCalledWith(
                expect.objectContaining({
                  input: {
                    languagePackConsentEnabled: true,
                    lockScreenPictureConsentEnabled: true,
                    appNumber: 3,
                    appStorageNumber: 2,
                  },
                }),
              );
              resolve();
            },
            onError: reject,
          },
        );
      }));

    it("should skip InstallOrUpdateApps and RestoreAppsStorage when the backup has no app", () =>
      new Promise<void>((resolve, reject) => {
        setupWaitForAppAndVersion();
        setupGetIsOnboarded();
        setupDeviceModel(DeviceModelId.STAX);
        setupRequestMasterConsent();
        setupUploadCustomLockScreen();
        setupInstallOrUpdateApps(); // registered but never invoked
        setupRestoreAppsStorage(); // registered but never invoked

        const backup = makeBackup({ clsHexImage: "0x0102" });

        const expectedStates: RestoreBackupDAState[] = [
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          pendingState(RestoreBackupSteps.GetIsOnboarded),
          pendingState(
            RestoreBackupSteps.RequestMasterConsent,
            UserInteractionRequired.GrantConsent,
          ),
          pendingState(RestoreBackupSteps.UploadCustomLockScreen),
          pendingState(RestoreBackupSteps.UploadCustomLockScreen),
          completedState({
            restoreStatus: RestoreBackupStatus.FULL,
            restoredLanguage: undefined,
            restoredCLS: true,
            restoredApps: undefined,
          }),
        ];

        testDeviceActionStates(
          makeDeviceAction(backup),
          expectedStates,
          makeDeviceActionInternalApiMock(),
          { onDone: resolve, onError: reject },
        );
      }));

    it("should skip UploadCustomLockScreen when the device does not support the feature, even if a CLS was backed up", () =>
      new Promise<void>((resolve, reject) => {
        setupWaitForAppAndVersion();
        setupGetIsOnboarded();
        setupDeviceModel(DeviceModelId.NANO_X);
        setupUploadCustomLockScreen(); // registered but never invoked

        const backup = makeBackup({ clsHexImage: "0x0102" });

        const expectedStates: RestoreBackupDAState[] = [
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          pendingState(RestoreBackupSteps.GetIsOnboarded),
          completedState({
            restoreStatus: RestoreBackupStatus.PARTIAL,
            restoredLanguage: undefined,
            restoredCLS: false,
            restoredApps: undefined,
          }),
        ];

        testDeviceActionStates(
          makeDeviceAction(backup),
          expectedStates,
          makeDeviceActionInternalApiMock(),
          { onDone: resolve, onError: reject },
        );
      }));

    it("should skip UploadCustomLockScreen when no CLS was backed up, even on a supported device", () =>
      new Promise<void>((resolve, reject) => {
        setupWaitForAppAndVersion();
        setupGetIsOnboarded();
        setupDeviceModel(DeviceModelId.STAX);
        setupRequestMasterConsent();
        setupUploadCustomLockScreen(); // registered but never invoked

        const expectedStates: RestoreBackupDAState[] = [
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          pendingState(RestoreBackupSteps.GetIsOnboarded),
          pendingState(
            RestoreBackupSteps.RequestMasterConsent,
            UserInteractionRequired.GrantConsent,
          ),
          completedState({
            restoreStatus: RestoreBackupStatus.FULL,
            restoredLanguage: undefined,
            restoredCLS: undefined,
            restoredApps: undefined,
          }),
        ];

        testDeviceActionStates(
          makeDeviceAction(),
          expectedStates,
          makeDeviceActionInternalApiMock(),
          { onDone: resolve, onError: reject },
        );
      }));

    describe("UploadCustomLockScreen required user interactions", () => {
      const runUploadCustomLockScreenInteractions = (
        deviceModelId: DeviceModelId,
        interactions: UserInteractionRequired[],
      ) =>
        new Promise<RestoreBackupDARequiredInteraction[]>((resolve, reject) => {
          setupWaitForAppAndVersion();
          setupGetIsOnboarded();
          setupDeviceModel(deviceModelId);
          setupRequestMasterConsent();
          setupUploadCustomLockScreenWithInteractions(interactions);

          const observed: RestoreBackupDARequiredInteraction[] = [];
          const { observable } = makeDeviceAction(
            makeBackup({ clsHexImage: "0x0102" }),
          )._execute(makeDeviceActionInternalApiMock());
          observable.subscribe({
            next: (state) => {
              if (
                state.status === DeviceActionStatus.Pending &&
                state.intermediateValue.step ===
                  RestoreBackupSteps.UploadCustomLockScreen
              ) {
                observed.push(state.intermediateValue.requiredUserInteraction);
              }
            },
            error: reject,
            complete: () => resolve(observed),
          });
        });

      const interactions = [
        UserInteractionRequired.UnlockDevice,
        UserInteractionRequired.ConfirmLoadImage,
        UserInteractionRequired.ConfirmCommitImage,
      ];

      it("should hide confirm load/commit image interactions but keep the others when master consent is granted", async () => {
        const observed = await runUploadCustomLockScreenInteractions(
          DeviceModelId.STAX,
          interactions,
        );

        expect(observed).toContain(UserInteractionRequired.UnlockDevice);
        expect(observed).not.toContain(
          UserInteractionRequired.ConfirmLoadImage,
        );
        expect(observed).not.toContain(
          UserInteractionRequired.ConfirmCommitImage,
        );
      });
    });

    it("should not fail and should keep going when the user refuses the language pack, app install, and CLS upload prompts", () =>
      new Promise<void>((resolve, reject) => {
        setupWaitForAppAndVersion();
        setupGetIsOnboarded();
        setupDeviceModel(DeviceModelId.STAX);
        setupRequestMasterConsent();
        setupInstallLanguagePackage(Left(new RefusedByUserDAError()));
        setupInstallOrUpdateApps(Left(new RefusedByUserDAError()));
        setupRestoreAppsStorage(appsStorageOutput([]));
        setupUploadCustomLockScreen(Left(new RefusedByUserDAError()));

        const backup = makeBackup({
          languageId: 1, // french
          installedApps: [{ appName: "App1", data: "0xaa" }],
          clsHexImage: "0x0102",
        });

        const expectedStates: RestoreBackupDAState[] = [
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          pendingState(RestoreBackupSteps.GetIsOnboarded),
          pendingState(
            RestoreBackupSteps.RequestMasterConsent,
            UserInteractionRequired.GrantConsent,
          ),
          pendingState(RestoreBackupSteps.InstallLanguagePackage),
          pendingState(RestoreBackupSteps.InstallLanguagePackage),
          pendingState(RestoreBackupSteps.InstallOrUpdateApps),
          pendingState(RestoreBackupSteps.InstallOrUpdateApps),
          pendingState(RestoreBackupSteps.RestoreAppsStorage),
          pendingState(RestoreBackupSteps.RestoreAppsStorage),
          pendingState(RestoreBackupSteps.UploadCustomLockScreen),
          pendingState(RestoreBackupSteps.UploadCustomLockScreen),
          completedState({
            restoreStatus: RestoreBackupStatus.PARTIAL,
            restoredLanguage: false,
            restoredCLS: false,
            restoredApps: [
              {
                appName: "App1",
                restoredApp: false,
                restoredAppStorage: false,
              },
            ],
          }),
        ];

        testDeviceActionStates(
          makeDeviceAction(backup),
          expectedStates,
          makeDeviceActionInternalApiMock(),
          { onDone: resolve, onError: reject },
        );
      }));

    it("should report a partial restore when an app storage is not restored", () =>
      new Promise<void>((resolve, reject) => {
        setupWaitForAppAndVersion();
        setupGetIsOnboarded();
        setupDeviceModel(DeviceModelId.STAX);
        setupRequestMasterConsent();
        setupInstallOrUpdateApps(
          Right({
            successfullyInstalled: [{ versionName: "App1" }],
            alreadyInstalled: [],
            missingApplications: [],
          }),
        );
        setupRestoreAppsStorage(
          appsStorageOutput([{ appName: "App1", restoredAppStorage: false }]),
        );

        const backup = makeBackup({
          installedApps: [{ appName: "App1", data: "0xaa" }],
        });

        const expectedStates: RestoreBackupDAState[] = [
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          pendingState(RestoreBackupSteps.GetIsOnboarded),
          pendingState(
            RestoreBackupSteps.RequestMasterConsent,
            UserInteractionRequired.GrantConsent,
          ),
          pendingState(RestoreBackupSteps.InstallOrUpdateApps),
          pendingState(RestoreBackupSteps.InstallOrUpdateApps),
          pendingState(RestoreBackupSteps.RestoreAppsStorage),
          pendingState(RestoreBackupSteps.RestoreAppsStorage),
          completedState({
            restoreStatus: RestoreBackupStatus.PARTIAL,
            restoredLanguage: undefined,
            restoredCLS: undefined,
            restoredApps: [
              {
                appName: "App1",
                restoredApp: true,
                restoredAppStorage: false,
              },
            ],
          }),
        ];

        testDeviceActionStates(
          makeDeviceAction(backup),
          expectedStates,
          makeDeviceActionInternalApiMock(),
          { onDone: resolve, onError: reject },
        );
      }));

    it("should stop and report out of memory when the language pack install runs out of memory", () =>
      new Promise<void>((resolve, reject) => {
        setupWaitForAppAndVersion();
        setupGetIsOnboarded();
        setupDeviceModel(DeviceModelId.STAX);
        setupRequestMasterConsent();
        setupInstallLanguagePackage(Left(new OutOfMemoryDAError()));
        setupInstallOrUpdateApps(); // registered but never invoked
        setupRestoreAppsStorage(); // registered but never invoked
        setupUploadCustomLockScreen(); // registered but never invoked

        const backup = makeBackup({
          languageId: 1, // french
          installedApps: [{ appName: "App1", data: "0xaa" }],
          clsHexImage: "0x0102",
        });

        const expectedStates: RestoreBackupDAState[] = [
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          pendingState(RestoreBackupSteps.GetIsOnboarded),
          pendingState(
            RestoreBackupSteps.RequestMasterConsent,
            UserInteractionRequired.GrantConsent,
          ),
          pendingState(RestoreBackupSteps.InstallLanguagePackage),
          pendingState(RestoreBackupSteps.InstallLanguagePackage),
          completedState({
            restoreStatus: RestoreBackupStatus.OUT_OF_MEMORY,
            restoredLanguage: false,
            restoredCLS: false,
            restoredApps: [
              {
                appName: "App1",
                restoredApp: false,
                restoredAppStorage: false,
              },
            ],
          }),
        ];

        testDeviceActionStates(
          makeDeviceAction(backup),
          expectedStates,
          makeDeviceActionInternalApiMock(),
          { onDone: resolve, onError: reject },
        );
      }));

    it("should stop and report out of memory when the apps install runs out of memory", () =>
      new Promise<void>((resolve, reject) => {
        setupWaitForAppAndVersion();
        setupGetIsOnboarded();
        setupDeviceModel(DeviceModelId.STAX);
        setupRequestMasterConsent();
        setupInstallLanguagePackage();
        setupInstallOrUpdateApps(Left(new OutOfMemoryDAError()));
        setupRestoreAppsStorage(); // registered but never invoked
        setupUploadCustomLockScreen(); // registered but never invoked

        const backup = makeBackup({
          languageId: 1, // french
          installedApps: [{ appName: "App1", data: "0xaa" }],
          clsHexImage: "0x0102",
        });

        const expectedStates: RestoreBackupDAState[] = [
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          pendingState(RestoreBackupSteps.GetIsOnboarded),
          pendingState(
            RestoreBackupSteps.RequestMasterConsent,
            UserInteractionRequired.GrantConsent,
          ),
          pendingState(RestoreBackupSteps.InstallLanguagePackage),
          pendingState(RestoreBackupSteps.InstallLanguagePackage),
          pendingState(RestoreBackupSteps.InstallOrUpdateApps),
          pendingState(RestoreBackupSteps.InstallOrUpdateApps),
          completedState({
            restoreStatus: RestoreBackupStatus.OUT_OF_MEMORY,
            restoredLanguage: true,
            restoredCLS: false,
            restoredApps: [
              {
                appName: "App1",
                restoredApp: false,
                restoredAppStorage: false,
              },
            ],
          }),
        ];

        testDeviceActionStates(
          makeDeviceAction(backup),
          expectedStates,
          makeDeviceActionInternalApiMock(),
          { onDone: resolve, onError: reject },
        );
      }));

    it("should stop and report out of memory but keep the restored apps storage when the apps storage restore runs out of memory", () =>
      new Promise<void>((resolve, reject) => {
        setupWaitForAppAndVersion();
        setupGetIsOnboarded();
        setupDeviceModel(DeviceModelId.STAX);
        setupRequestMasterConsent();
        setupInstallOrUpdateApps(
          Right({
            successfullyInstalled: [
              { versionName: "App1" },
              { versionName: "App2" },
            ],
            alreadyInstalled: [],
            missingApplications: [],
          }),
        );
        setupRestoreAppsStorage(
          appsStorageOutput(
            [
              { appName: "App1", restoredAppStorage: true },
              { appName: "App2", restoredAppStorage: false },
            ],
            true,
          ),
        );
        setupUploadCustomLockScreen(); // registered but never invoked

        const backup = makeBackup({
          installedApps: [
            { appName: "App1", data: "0xaa" },
            { appName: "App2", data: "0xbb" },
          ],
          clsHexImage: "0x0102",
        });

        const expectedStates: RestoreBackupDAState[] = [
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          pendingState(RestoreBackupSteps.GetIsOnboarded),
          pendingState(
            RestoreBackupSteps.RequestMasterConsent,
            UserInteractionRequired.GrantConsent,
          ),
          pendingState(RestoreBackupSteps.InstallOrUpdateApps),
          pendingState(RestoreBackupSteps.InstallOrUpdateApps),
          pendingState(RestoreBackupSteps.RestoreAppsStorage),
          pendingState(RestoreBackupSteps.RestoreAppsStorage),
          completedState({
            restoreStatus: RestoreBackupStatus.OUT_OF_MEMORY,
            restoredLanguage: undefined,
            restoredCLS: false,
            restoredApps: [
              {
                appName: "App1",
                restoredApp: true,
                restoredAppStorage: true,
              },
              {
                appName: "App2",
                restoredApp: true,
                restoredAppStorage: false,
              },
            ],
          }),
        ];

        testDeviceActionStates(
          makeDeviceAction(backup),
          expectedStates,
          makeDeviceActionInternalApiMock(),
          { onDone: resolve, onError: reject },
        );
      }));

    it("should complete and report out of memory when the CLS upload runs out of memory", () =>
      new Promise<void>((resolve, reject) => {
        setupWaitForAppAndVersion();
        setupGetIsOnboarded();
        setupDeviceModel(DeviceModelId.STAX);
        setupRequestMasterConsent();
        setupUploadCustomLockScreen(Left(new OutOfMemoryDAError()));

        const backup = makeBackup({
          clsHexImage: "0x0102",
        });

        const expectedStates: RestoreBackupDAState[] = [
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          pendingState(RestoreBackupSteps.GetIsOnboarded),
          pendingState(
            RestoreBackupSteps.RequestMasterConsent,
            UserInteractionRequired.GrantConsent,
          ),
          pendingState(RestoreBackupSteps.UploadCustomLockScreen),
          pendingState(RestoreBackupSteps.UploadCustomLockScreen),
          completedState({
            restoreStatus: RestoreBackupStatus.OUT_OF_MEMORY,
            restoredLanguage: undefined,
            restoredCLS: false,
            restoredApps: undefined,
          }),
        ];

        testDeviceActionStates(
          makeDeviceAction(backup),
          expectedStates,
          makeDeviceActionInternalApiMock(),
          { onDone: resolve, onError: reject },
        );
      }));

    describe("Security Key app", () => {
      const SECURITY_KEY = "Security Key";

      const mockInstallOrUpdateApps = (output: Either<unknown, unknown>) =>
        createMockActorMachine(output) as unknown as ReturnType<
          typeof installOrUpdateApps
        >;

      // The restore storage actor records the apps it receives, in order, and
      // restores the storage of each of them.
      const setupRestoreAppsStorageCapturingInput = () => {
        const receivedAppNames: string[][] = [];
        vi.mocked(restoreAppsStorage).mockReturnValue(
          createMachine({
            context: ({
              input,
            }: {
              input: { backupApps: { appName: string }[] };
            }) => {
              const appNames = input.backupApps.map((app) => app.appName);
              receivedAppNames.push(appNames);
              return {
                appNames,
                intermediateValue: {
                  requiredUserInteraction: UserInteractionRequired.None,
                },
              };
            },
            initial: "ready",
            states: {
              ready: { after: { 0: "done" } },
              done: { type: "final" },
            },
            output: ({ context }: { context: { appNames: string[] } }) =>
              appsStorageOutput(
                context.appNames.map((appName) => ({
                  appName,
                  restoredAppStorage: true,
                })),
              ),
          }) as unknown as ReturnType<typeof restoreAppsStorage>,
        );
        return receivedAppNames;
      };

      const setupUntilInstallOrUpdateApps = () => {
        setupWaitForAppAndVersion();
        setupGetIsOnboarded();
        setupDeviceModel(DeviceModelId.STAX);
        setupRequestMasterConsent();
      };

      const statesUntilInstallOrUpdateApps = (): RestoreBackupDAState[] => [
        pendingState(RestoreBackupSteps.WaitForAppAndVersion),
        pendingState(RestoreBackupSteps.WaitForAppAndVersion),
        pendingState(RestoreBackupSteps.GetIsOnboarded),
        pendingState(
          RestoreBackupSteps.RequestMasterConsent,
          UserInteractionRequired.GrantConsent,
        ),
        pendingState(RestoreBackupSteps.InstallOrUpdateApps),
        pendingState(RestoreBackupSteps.InstallOrUpdateApps),
      ];

      const installed = (...appNames: string[]) =>
        Right({
          successfullyInstalled: appNames.map((versionName) => ({
            versionName,
          })),
          alreadyInstalled: [],
          missingApplications: [],
        });

      // Factory calls order: Security Key pass first, then the other apps.
      const setupInstallPasses = (
        securityKeyPass: Either<unknown, unknown>,
        otherAppsPass: Either<unknown, unknown> = installed(),
      ) =>
        vi
          .mocked(installOrUpdateApps)
          .mockReturnValueOnce(mockInstallOrUpdateApps(securityKeyPass))
          .mockReturnValueOnce(mockInstallOrUpdateApps(otherAppsPass));

      const backupWithSecurityKey = () =>
        makeBackup({
          installedApps: [
            { appName: "App1", data: "0xaa" },
            { appName: SECURITY_KEY, data: "0xbb" },
          ],
          clsHexImage: "0x0102",
        });

      it("should install the Security Key app and restore its data in a first pass, before the other apps", async () => {
        setupUntilInstallOrUpdateApps();
        setupInstallPasses(installed(SECURITY_KEY), installed("App1"));
        const receivedAppNames = setupRestoreAppsStorageCapturingInput();
        setupUploadCustomLockScreen();

        await new Promise<void>((resolve, reject) =>
          testDeviceActionStates(
            makeDeviceAction(backupWithSecurityKey()),
            [
              ...statesUntilInstallOrUpdateApps(),
              pendingState(RestoreBackupSteps.RestoreAppsStorage),
              pendingState(RestoreBackupSteps.RestoreAppsStorage),
              pendingState(RestoreBackupSteps.InstallOrUpdateApps),
              pendingState(RestoreBackupSteps.InstallOrUpdateApps),
              pendingState(RestoreBackupSteps.RestoreAppsStorage),
              pendingState(RestoreBackupSteps.RestoreAppsStorage),
              pendingState(RestoreBackupSteps.UploadCustomLockScreen),
              pendingState(RestoreBackupSteps.UploadCustomLockScreen),
              completedState({
                restoreStatus: RestoreBackupStatus.FULL,
                restoredLanguage: undefined,
                restoredCLS: true,
                restoredApps: [
                  {
                    appName: "App1",
                    restoredApp: true,
                    restoredAppStorage: true,
                  },
                  {
                    appName: SECURITY_KEY,
                    restoredApp: true,
                    restoredAppStorage: true,
                  },
                ],
              }),
            ],
            makeDeviceActionInternalApiMock(),
            { onDone: resolve, onError: reject },
          ),
        );

        expect(vi.mocked(installOrUpdateApps).mock.calls[0]![2]).toEqual([
          { name: SECURITY_KEY },
        ]);
        expect(vi.mocked(installOrUpdateApps).mock.calls[1]![2]).toEqual([
          { name: "App1" },
        ]);
        expect(receivedAppNames).toEqual([[SECURITY_KEY], ["App1"]]);
      });

      it("should keep the restored Security Key app when the other apps install runs out of memory", async () => {
        setupUntilInstallOrUpdateApps();
        setupInstallPasses(
          installed(SECURITY_KEY),
          Left(new OutOfMemoryDAError()),
        );
        const receivedAppNames = setupRestoreAppsStorageCapturingInput();
        setupUploadCustomLockScreen(); // registered but never invoked

        await new Promise<void>((resolve, reject) =>
          testDeviceActionStates(
            makeDeviceAction(backupWithSecurityKey()),
            [
              ...statesUntilInstallOrUpdateApps(),
              pendingState(RestoreBackupSteps.RestoreAppsStorage),
              pendingState(RestoreBackupSteps.RestoreAppsStorage),
              pendingState(RestoreBackupSteps.InstallOrUpdateApps),
              pendingState(RestoreBackupSteps.InstallOrUpdateApps),
              completedState({
                restoreStatus: RestoreBackupStatus.OUT_OF_MEMORY,
                restoredLanguage: undefined,
                restoredCLS: false,
                restoredApps: [
                  {
                    appName: "App1",
                    restoredApp: false,
                    restoredAppStorage: false,
                  },
                  {
                    appName: SECURITY_KEY,
                    restoredApp: true,
                    restoredAppStorage: true,
                  },
                ],
              }),
            ],
            makeDeviceActionInternalApiMock(),
            { onDone: resolve, onError: reject },
          ),
        );

        expect(receivedAppNames).toEqual([[SECURITY_KEY]]);
      });

      it("should stop when the Security Key app install runs out of memory", () =>
        new Promise<void>((resolve, reject) => {
          setupUntilInstallOrUpdateApps();
          setupInstallPasses(Left(new OutOfMemoryDAError()));
          setupRestoreAppsStorage(); // registered but never invoked
          setupUploadCustomLockScreen(); // registered but never invoked

          testDeviceActionStates(
            makeDeviceAction(backupWithSecurityKey()),
            [
              ...statesUntilInstallOrUpdateApps(),
              completedState({
                restoreStatus: RestoreBackupStatus.OUT_OF_MEMORY,
                restoredLanguage: undefined,
                restoredCLS: false,
                restoredApps: [
                  {
                    appName: "App1",
                    restoredApp: false,
                    restoredAppStorage: false,
                  },
                  {
                    appName: SECURITY_KEY,
                    restoredApp: false,
                    restoredAppStorage: false,
                  },
                ],
              }),
            ],
            makeDeviceActionInternalApiMock(),
            { onDone: resolve, onError: reject },
          );
        }));

      it("should stop when the Security Key app storage restore runs out of memory", () =>
        new Promise<void>((resolve, reject) => {
          setupUntilInstallOrUpdateApps();
          setupInstallPasses(installed(SECURITY_KEY));
          setupRestoreAppsStorage(
            appsStorageOutput(
              [{ appName: SECURITY_KEY, restoredAppStorage: false }],
              true,
            ),
          );
          setupUploadCustomLockScreen(); // registered but never invoked

          testDeviceActionStates(
            makeDeviceAction(backupWithSecurityKey()),
            [
              ...statesUntilInstallOrUpdateApps(),
              pendingState(RestoreBackupSteps.RestoreAppsStorage),
              pendingState(RestoreBackupSteps.RestoreAppsStorage),
              completedState({
                restoreStatus: RestoreBackupStatus.OUT_OF_MEMORY,
                restoredLanguage: undefined,
                restoredCLS: false,
                restoredApps: [
                  {
                    appName: "App1",
                    restoredApp: false,
                    restoredAppStorage: false,
                  },
                  {
                    appName: SECURITY_KEY,
                    restoredApp: true,
                    restoredAppStorage: false,
                  },
                ],
              }),
            ],
            makeDeviceActionInternalApiMock(),
            { onDone: resolve, onError: reject },
          );
        }));

      it("should keep going with the other apps when the user refuses the Security Key app install", async () => {
        setupUntilInstallOrUpdateApps();
        setupInstallPasses(Left(new RefusedByUserDAError()), installed("App1"));
        const receivedAppNames = setupRestoreAppsStorageCapturingInput();
        setupUploadCustomLockScreen();

        await new Promise<void>((resolve, reject) =>
          testDeviceActionStates(
            makeDeviceAction(backupWithSecurityKey()),
            [
              ...statesUntilInstallOrUpdateApps(),
              pendingState(RestoreBackupSteps.InstallOrUpdateApps),
              pendingState(RestoreBackupSteps.InstallOrUpdateApps),
              pendingState(RestoreBackupSteps.RestoreAppsStorage),
              pendingState(RestoreBackupSteps.RestoreAppsStorage),
              pendingState(RestoreBackupSteps.UploadCustomLockScreen),
              pendingState(RestoreBackupSteps.UploadCustomLockScreen),
              completedState({
                restoreStatus: RestoreBackupStatus.PARTIAL,
                restoredLanguage: undefined,
                restoredCLS: true,
                restoredApps: [
                  {
                    appName: "App1",
                    restoredApp: true,
                    restoredAppStorage: true,
                  },
                  {
                    appName: SECURITY_KEY,
                    restoredApp: false,
                    restoredAppStorage: false,
                  },
                ],
              }),
            ],
            makeDeviceActionInternalApiMock(),
            { onDone: resolve, onError: reject },
          ),
        );

        expect(receivedAppNames).toEqual([["App1"]]);
      });

      it("should skip the Security Key app storage restore and the other apps steps when it is the only app and has no data", () =>
        new Promise<void>((resolve, reject) => {
          setupUntilInstallOrUpdateApps();
          setupInstallPasses(
            Right({
              successfullyInstalled: [],
              alreadyInstalled: [SECURITY_KEY],
              missingApplications: [],
            }),
          );
          setupRestoreAppsStorage(); // registered but never invoked

          testDeviceActionStates(
            makeDeviceAction(
              makeBackup({
                installedApps: [{ appName: SECURITY_KEY, data: undefined }],
              }),
            ),
            [
              ...statesUntilInstallOrUpdateApps(),
              completedState({
                restoreStatus: RestoreBackupStatus.FULL,
                restoredLanguage: undefined,
                restoredCLS: undefined,
                restoredApps: [
                  {
                    appName: SECURITY_KEY,
                    restoredApp: true,
                    restoredAppStorage: undefined,
                  },
                ],
              }),
            ],
            makeDeviceActionInternalApiMock(),
            { onDone: resolve, onError: reject },
          );
        }));
    });
  });

  // ─── Error ──────────────────────────────────────────────────────────────────

  describe("Error", () => {
    it("should go to Error when waitForAppAndVersion returns Left", () =>
      new Promise<void>((resolve, reject) => {
        const error = new UnknownDAError("waitForAppAndVersion failed");
        vi.mocked(waitForAppAndVersion).mockReturnValue(
          createMockActorMachine(Left(error)) as unknown as ReturnType<
            typeof waitForAppAndVersion
          >,
        );

        const expectedStates: RestoreBackupDAState[] = [
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          errorState(error),
        ];

        testDeviceActionStates(
          makeDeviceAction(),
          expectedStates,
          makeDeviceActionInternalApiMock(),
          { onDone: resolve, onError: reject },
        );
      }));

    it("should go to Error when goToDashboard returns Left", () =>
      new Promise<void>((resolve, reject) => {
        setupWaitForAppAndVersion("Bitcoin");
        const error = new UnknownDAError("goToDashboard failed");
        setupGoToDashboard(Left(error));

        const expectedStates: RestoreBackupDAState[] = [
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          pendingState(RestoreBackupSteps.GoToDashboard),
          pendingState(RestoreBackupSteps.GoToDashboard),
          errorState(error),
        ];

        testDeviceActionStates(
          makeDeviceAction(),
          expectedStates,
          makeDeviceActionInternalApiMock(),
          { onDone: resolve, onError: reject },
        );
      }));

    it("should go to Error when getIsOnboarded returns Left", () =>
      new Promise<void>((resolve, reject) => {
        setupWaitForAppAndVersion();
        const error = new GetIsOnboardedError(new Error("command failed"));
        setupGetIsOnboarded(Left(error));

        const expectedStates: RestoreBackupDAState[] = [
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          pendingState(RestoreBackupSteps.GetIsOnboarded),
          errorState(error),
        ];

        testDeviceActionStates(
          makeDeviceAction(),
          expectedStates,
          makeDeviceActionInternalApiMock(),
          { onDone: resolve, onError: reject },
        );
      }));

    it("should go to Error when requestMasterConsent fails with a fatal (non-refusal) error", () =>
      new Promise<void>((resolve, reject) => {
        setupWaitForAppAndVersion();
        setupGetIsOnboarded();
        setupDeviceModel(DeviceModelId.STAX);
        const error = new RequestMasterConsentError(
          new Error("command failed"),
        );
        setupRequestMasterConsent(Left(error));

        const expectedStates: RestoreBackupDAState[] = [
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          pendingState(RestoreBackupSteps.GetIsOnboarded),
          pendingState(
            RestoreBackupSteps.RequestMasterConsent,
            UserInteractionRequired.GrantConsent,
          ),
          errorState(error),
        ];

        testDeviceActionStates(
          makeDeviceAction(),
          expectedStates,
          makeDeviceActionInternalApiMock(),
          { onDone: resolve, onError: reject },
        );
      }));

    it("should go to Error when installLanguagePackage fails with a fatal (non-refusal) error", () =>
      new Promise<void>((resolve, reject) => {
        setupWaitForAppAndVersion();
        setupGetIsOnboarded();
        setupDeviceModel(DeviceModelId.STAX);
        setupRequestMasterConsent();
        const error = new UnknownDAError("installLanguagePackage failed");
        setupInstallLanguagePackage(Left(error));

        const backup = makeBackup({ languageId: 1 }); // french

        const expectedStates: RestoreBackupDAState[] = [
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          pendingState(RestoreBackupSteps.GetIsOnboarded),
          pendingState(
            RestoreBackupSteps.RequestMasterConsent,
            UserInteractionRequired.GrantConsent,
          ),
          pendingState(RestoreBackupSteps.InstallLanguagePackage),
          pendingState(RestoreBackupSteps.InstallLanguagePackage),
          errorState(error),
        ];

        testDeviceActionStates(
          makeDeviceAction(backup),
          expectedStates,
          makeDeviceActionInternalApiMock(),
          { onDone: resolve, onError: reject },
        );
      }));

    it("should go to Error when installOrUpdateApps fails with a fatal (non-refusal) error", () =>
      new Promise<void>((resolve, reject) => {
        setupWaitForAppAndVersion();
        setupGetIsOnboarded();
        setupDeviceModel(DeviceModelId.STAX);
        setupRequestMasterConsent();
        const error = new UnknownDAError("installOrUpdateApps failed");
        setupInstallOrUpdateApps(Left(error));

        const backup = makeBackup({
          installedApps: [{ appName: "App1", data: "0xaa" }],
        });

        const expectedStates: RestoreBackupDAState[] = [
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          pendingState(RestoreBackupSteps.GetIsOnboarded),
          pendingState(
            RestoreBackupSteps.RequestMasterConsent,
            UserInteractionRequired.GrantConsent,
          ),
          pendingState(RestoreBackupSteps.InstallOrUpdateApps),
          pendingState(RestoreBackupSteps.InstallOrUpdateApps),
          errorState(error),
        ];

        testDeviceActionStates(
          makeDeviceAction(backup),
          expectedStates,
          makeDeviceActionInternalApiMock(),
          { onDone: resolve, onError: reject },
        );
      }));

    it("should go to Error when restoreAppsStorage returns Left", () =>
      new Promise<void>((resolve, reject) => {
        setupWaitForAppAndVersion();
        setupGetIsOnboarded();
        setupDeviceModel(DeviceModelId.STAX);
        setupRequestMasterConsent();
        setupInstallOrUpdateApps(
          Right({
            successfullyInstalled: [{ versionName: "App1" }],
            alreadyInstalled: [],
            missingApplications: [],
          }),
        );
        const error = new UnknownDAError("restoreAppsStorage failed");
        setupRestoreAppsStorage(Left(error));

        const backup = makeBackup({
          installedApps: [{ appName: "App1", data: "0xaa" }],
        });

        const expectedStates: RestoreBackupDAState[] = [
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          pendingState(RestoreBackupSteps.GetIsOnboarded),
          pendingState(
            RestoreBackupSteps.RequestMasterConsent,
            UserInteractionRequired.GrantConsent,
          ),
          pendingState(RestoreBackupSteps.InstallOrUpdateApps),
          pendingState(RestoreBackupSteps.InstallOrUpdateApps),
          pendingState(RestoreBackupSteps.RestoreAppsStorage),
          pendingState(RestoreBackupSteps.RestoreAppsStorage),
          errorState(error),
        ];

        testDeviceActionStates(
          makeDeviceAction(backup),
          expectedStates,
          makeDeviceActionInternalApiMock(),
          { onDone: resolve, onError: reject },
        );
      }));

    it("should go to Error when uploadCustomLockScreen fails with a fatal (non-refusal) error", () =>
      new Promise<void>((resolve, reject) => {
        setupWaitForAppAndVersion();
        setupGetIsOnboarded();
        setupDeviceModel(DeviceModelId.STAX);
        setupRequestMasterConsent();
        const error = new UnknownDAError("uploadCustomLockScreen failed");
        setupUploadCustomLockScreen(Left(error));

        const backup = makeBackup({ clsHexImage: "0x0102" });

        const expectedStates: RestoreBackupDAState[] = [
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          pendingState(RestoreBackupSteps.WaitForAppAndVersion),
          pendingState(RestoreBackupSteps.GetIsOnboarded),
          pendingState(
            RestoreBackupSteps.RequestMasterConsent,
            UserInteractionRequired.GrantConsent,
          ),
          pendingState(RestoreBackupSteps.UploadCustomLockScreen),
          pendingState(RestoreBackupSteps.UploadCustomLockScreen),
          errorState(error),
        ];

        testDeviceActionStates(
          makeDeviceAction(backup),
          expectedStates,
          makeDeviceActionInternalApiMock(),
          { onDone: resolve, onError: reject },
        );
      }));
  });
});
