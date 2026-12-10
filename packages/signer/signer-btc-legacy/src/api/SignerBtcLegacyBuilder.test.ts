import { type DeviceManagementKit } from "@ledgerhq/device-management-kit";

import { type LegacyCoinProfile } from "@api/model/LegacyCoinProfile";
import { LITECOIN_PROFILE } from "@api/profiles/litecoinProfile";
import { SignerBtcLegacyBuilder } from "@api/SignerBtcLegacyBuilder";
import { DefaultSignerBtcLegacy } from "@internal/DefaultSignerBtcLegacy";
import { externalTypes } from "@internal/externalTypes";

describe("SignerBtcLegacyBuilder", () => {
  const dmk = {
    getLoggerFactory: vi.fn().mockReturnValue(vi.fn()),
  } as unknown as DeviceManagementKit;
  const defaultConstructorArgs = {
    dmk,
    sessionId: "",
    profile: LITECOIN_PROFILE,
  };

  it("should build a DefaultSignerBtcLegacy", () => {
    const signer = new SignerBtcLegacyBuilder(defaultConstructorArgs).build();

    expect(signer).toBeInstanceOf(DefaultSignerBtcLegacy);
  });

  it("should bind the given profile", () => {
    const signer = new SignerBtcLegacyBuilder(defaultConstructorArgs).build();

    expect(
      signer["_container"].get<LegacyCoinProfile>(externalTypes.Profile),
    ).toBe(LITECOIN_PROFILE);
  });
});
