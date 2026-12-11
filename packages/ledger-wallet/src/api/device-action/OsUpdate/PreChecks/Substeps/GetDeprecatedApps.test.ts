import {
  type GetOsVersionResponse,
  OnboardingState,
  SeedWordCount,
} from "@ledgerhq/device-management-kit";
import { EitherAsync } from "purify-ts";

import { makeDeviceActionInternalApiMock } from "@api/device-action/__test-utils__/makeInternalApi";
import { GetDeprecatedAppsError } from "@api/device-action/OsUpdate/PreChecks/GetDeprecatedAppsDeviceActionErrors";
import { getDeprecatedApps } from "@api/device-action/OsUpdate/PreChecks/Substeps/GetDeprecatedApps";

const rightAsync = <T>(value: T) =>
  EitherAsync<unknown, T>(() => Promise.resolve(value));

const leftAsync = (error: unknown) =>
  EitherAsync<unknown, never>(({ throwE }) => Promise.resolve(throwE(error)));

describe("GetDeprecatedApps", () => {
  const apiMock = makeDeviceActionInternalApiMock();

  const getOsVersionResponse = {
    isBootloader: false,
    isOsu: false,
    targetId: 0x33200004,
    seTargetId: 0x33200004,
    mcuTargetId: undefined,
    seVersion: "1.3.0",
    seFlags: new Uint8Array([0xe6, 0x00, 0x00, 0x00]),
    mcuSephVersion: "1.0.0",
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
  const bitcoin = "Bitcoin";
  const ethereum = "Ethereum";

  const managerApiMock = {
    getAppList: vi.fn(),
  };

  beforeEach(() => {
    vi.resetAllMocks();
    apiMock.getManagerApiService.mockReturnValue(managerApiMock as never);
  });

  it("Should return the installed apps missing from the catalog of the target OS version", async () => {
    managerApiMock.getAppList.mockReturnValue(
      rightAsync([{ versionName: bitcoin }]),
    );

    const result = await getDeprecatedApps(apiMock)({
      input: {
        getOsVersionResponse,
        targetOsVersion,
        installedApps: [bitcoin, ethereum],
      },
    });

    expect(result.extract()).toEqual([ethereum]);
    expect(managerApiMock.getAppList).toHaveBeenCalledWith({
      ...getOsVersionResponse,
      seVersion: targetOsVersion,
    });
  });

  it("Should return an empty array when all installed apps are in the catalog", async () => {
    managerApiMock.getAppList.mockReturnValue(
      rightAsync([{ versionName: bitcoin }, { versionName: ethereum }]),
    );

    const result = await getDeprecatedApps(apiMock)({
      input: {
        getOsVersionResponse,
        targetOsVersion,
        installedApps: [bitcoin, ethereum],
      },
    });

    expect(result.extract()).toEqual([]);
  });

  it("Should fail when the catalog request fails", async () => {
    const error = new Error("catalog failed");
    managerApiMock.getAppList.mockReturnValue(leftAsync(error));

    const result = await getDeprecatedApps(apiMock)({
      input: {
        getOsVersionResponse,
        targetOsVersion,
        installedApps: [bitcoin],
      },
    });

    expect(result.extract()).toEqual(new GetDeprecatedAppsError(error));
  });
});
