import {
  DeviceActionStatus,
  type GetOsVersionResponse,
  OnboardingState,
  SeedWordCount,
  UnknownDAError,
} from "@ledgerhq/device-management-kit";
import { type Either, Left, Right } from "purify-ts";
import { lastValueFrom } from "rxjs";
import { assign, createMachine } from "xstate";

import { makeDeviceActionInternalApiMock } from "@api/device-action/__test-utils__/makeInternalApi";
import { getOsVersion } from "@api/device-action/OsUpdate/Shared/Substeps/GetOsVersion";
import { goToDashboard } from "@api/device-action/OsUpdate/Shared/Substeps/GoToDashboard";
import { waitForAppAndVersion } from "@api/device-action/OsUpdate/Shared/Substeps/WaitForAppAndVersion";

import { genuineCheck } from "./Substeps/GenuineCheck";
import { getCustomLockScreenInfo } from "./Substeps/GetCustomLockScreenInfo";
import { getDeviceMetadata } from "./Substeps/GetDeviceMetadata";
import { getDeviceName } from "./Substeps/GetDeviceName";
import { resolveOsUpdatePath } from "./Substeps/ResolveOsUpdatePath";
import { ComputeDeviceContextDeviceAction } from "./ComputeDeviceContextDeviceAction";
import { type ComputeDeviceContextDAState } from "./types";

vi.mock("@api/device-action/OsUpdate/Shared/Substeps/WaitForAppAndVersion");
vi.mock("@api/device-action/OsUpdate/Shared/Substeps/GoToDashboard");
vi.mock("@api/device-action/OsUpdate/Shared/Substeps/GetOsVersion");
vi.mock("./Substeps/GenuineCheck");
vi.mock("./Substeps/GetDeviceName");
vi.mock("./Substeps/GetDeviceMetadata");
vi.mock("./Substeps/GetCustomLockScreenInfo");
vi.mock("./Substeps/ResolveOsUpdatePath");

const mockMachine = (output: Either<unknown, unknown>) =>
  createMachine({
    initial: "ready",
    states: {
      ready: {
        after: { 0: "done" },
        entry: assign({
          intermediateValue: () => ({ requiredUserInteraction: "none" }),
        }),
      },
      done: { type: "final" },
    },
    output: () => output,
  });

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

const app = (bytes: number) => ({ bytes }) as never;

const metadata = {
  firmwareVersion: { os: "1.3.0", mcu: "1", bootloader: "1" },
  firmwareUpdateContext: { currentFirmware: { bytes: 1000 } },
  applications: [app(1500), app(500)],
  applicationsUpdates: [app(1500)],
  installedLanguages: [{ id: 1, size: 100 }],
  catalog: { applications: [app(1), app(2), app(3)], languagePackages: [] },
  customImage: { size: 0 },
};

const deviceModel = {
  id: "stax",
  productName: "Ledger Stax",
  memorySize: 10_000,
  getBlockSize: () => 500,
};

describe("ComputeDeviceContextDeviceAction", () => {
  const nameHandler = vi.fn();

  const setup = ({
    osVersion = Right(getOsVersionResponse) as Either<
      unknown,
      GetOsVersionResponse
    >,
    genuine = Right({ isGenuine: true }) as Either<unknown, unknown>,
    name = Right("My Nano") as Either<unknown, string>,
    metadataResult = Right(metadata) as Either<unknown, unknown>,
  } = {}) => {
    vi.mocked(waitForAppAndVersion).mockReturnValue(
      mockMachine(Right({ name: "BOLOS", version: "1.0.0" })) as never,
    );
    vi.mocked(goToDashboard).mockReturnValue(
      mockMachine(Right(undefined)) as never,
    );
    vi.mocked(getOsVersion).mockReturnValue((() =>
      Promise.resolve(osVersion)) as never);
    vi.mocked(genuineCheck).mockReturnValue(mockMachine(genuine) as never);
    nameHandler.mockResolvedValue(name);
    vi.mocked(getDeviceName).mockReturnValue(nameHandler as never);
    vi.mocked(getDeviceMetadata).mockReturnValue(
      mockMachine(metadataResult) as never,
    );
    vi.mocked(getCustomLockScreenInfo).mockReturnValue(
      mockMachine(
        Right({ hasCustomLockScreen: true, sizeBytes: 600, hash: "abc" }),
      ) as never,
    );
    vi.mocked(resolveOsUpdatePath).mockReturnValue(
      mockMachine(Right([])) as never,
    );
  };

  const run = async (): Promise<ComputeDeviceContextDAState> => {
    const internalApi = makeDeviceActionInternalApiMock();
    internalApi.getDeviceModel.mockReturnValue(deviceModel as never);
    const { observable } = new ComputeDeviceContextDeviceAction({
      input: { unlockTimeout: 1000 },
    })._execute(internalApi);
    return lastValueFrom(observable);
  };

  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("returns a ready context for an unlocked, seeded and genuine device", async () => {
    setup();

    const state = await run();

    expect(state).toStrictEqual({
      status: DeviceActionStatus.Completed,
      output: {
        outcome: "ready",
        context: {
          metadata: {
            model: "stax",
            name: "My Nano",
            storage: {
              blockSize: 500,
              totalBlocks: 20,
              appsBlocks: 4,
              osBlocks: 2,
              languagesBlocks: 1,
              customLockScreenBlocks: 2,
              freeBlocks: 11,
            },
          },
          firmware: { version: "1.3.0", osBytes: 1000, osUpdates: [] },
          language: { available: [], installed: [{ id: 1, size: 100 }] },
          apps: {
            available: metadata.catalog.applications,
            installed: metadata.applications,
            updatable: metadata.applicationsUpdates,
          },
          customLockScreen: {
            hasCustomLockScreen: true,
            sizeBytes: 600,
            hash: "abc",
          },
        },
      },
    });
  });

  it("falls back to the model name when the device name is unavailable", async () => {
    setup({ name: Left(new Error("boom")) });

    const state = await run();

    expect(state).toMatchObject({
      output: { context: { metadata: { name: "Ledger Stax" } } },
    });
  });

  it("falls back to the model name when the device name is empty", async () => {
    setup({ name: Right("") });

    const state = await run();

    expect(state).toMatchObject({
      output: { context: { metadata: { name: "Ledger Stax" } } },
    });
  });

  it.each([
    [
      "unseeded",
      {
        ...getOsVersionResponse,
        secureElementFlags: {
          ...getOsVersionResponse.secureElementFlags,
          isOnboarded: false,
        },
      },
    ],
    ["bootloader_mode", { ...getOsVersionResponse, isBootloader: true }],
    ["osu_mode", { ...getOsVersionResponse, isOsu: true }],
  ])("is blocked with reason %s", async (reason, osVersion) => {
    setup({ osVersion: Right(osVersion) });

    const state = await run();

    expect(state).toStrictEqual({
      status: DeviceActionStatus.Completed,
      output: { outcome: "blocked", reason },
    });
  });

  it("is blocked as counterfeit when the genuine check fails", async () => {
    setup({ genuine: Right({ isGenuine: false }) });

    const state = await run();

    expect(state).toStrictEqual({
      status: DeviceActionStatus.Completed,
      output: { outcome: "blocked", reason: "counterfeit" },
    });
  });

  it("returns the error of the genuine check when the secure connection is refused", async () => {
    const error = new UnknownDAError("refused");
    setup({ genuine: Left(error) });

    const state = await run();

    expect(state).toStrictEqual({ status: DeviceActionStatus.Error, error });
  });

  it("returns the error when reading the OS version fails", async () => {
    const error = new UnknownDAError("disconnected");
    setup({ osVersion: Left(error) });

    const state = await run();

    expect(state).toStrictEqual({ status: DeviceActionStatus.Error, error });
  });

  it("returns the error when fetching the device metadata fails", async () => {
    const error = new UnknownDAError("metadata");
    setup({ metadataResult: Left(error) });

    const state = await run();

    expect(state).toStrictEqual({ status: DeviceActionStatus.Error, error });
  });
});
