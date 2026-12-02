import { type DeviceManagementKit } from "@ledgerhq/device-management-kit";
import { describe, expect, it } from "vitest";

import { type MemberKeyPair } from "@api/crypto/MemberKeyPair";
import {
  type LKRPV2Mode,
  lkrpV2Modes,
} from "@api/LedgerKeyringProtocolV2Builder";
import { makeContainer } from "@internal/di";
import { AuthenticateWithDeviceUseCase } from "@internal/use-cases/authentication/AuthenticateWithDeviceUseCase";
import { AuthenticateWithKeyPairUseCase } from "@internal/use-cases/authentication/AuthenticateWithKeyPairUseCase";
import { DecryptDataUseCase } from "@internal/use-cases/encryption/DecryptDataUseCase";
import { EncryptDataUseCase } from "@internal/use-cases/encryption/EncryptDataUseCase";
import { AddMembersWithDeviceUseCase } from "@internal/use-cases/members/AddMembersWithDeviceUseCase";
import { AddMembersWithKeyPairUseCase } from "@internal/use-cases/members/AddMembersWithKeyPairUseCase";
import { GetMembersUseCase } from "@internal/use-cases/members/GetMembersUseCase";
import { RemoveMembersWithDeviceUseCase } from "@internal/use-cases/members/RemoveMembersWithDeviceUseCase";
import { RemoveMembersWithKeyPairUseCase } from "@internal/use-cases/members/RemoveMembersWithKeyPairUseCase";
import { CloseStreamWithDeviceUseCase } from "@internal/use-cases/stream/CloseStreamWithDeviceUseCase";
import { CloseStreamWithKeyPairUseCase } from "@internal/use-cases/stream/CloseStreamWithKeyPairUseCase";
import { DeleteTrustchainWithDeviceUseCase } from "@internal/use-cases/trustchain/DeleteTrustchainWithDeviceUseCase";
import { DeleteTrustchainWithKeyPairUseCase } from "@internal/use-cases/trustchain/DeleteTrustchainWithKeyPairUseCase";

import { useCasesTypes } from "./useCasesTypes";

const shared = {
  GetMembersUseCase,
  EncryptDataUseCase,
  DecryptDataUseCase,
};

describe.each<[LKRPV2Mode, Record<keyof typeof useCasesTypes, unknown>]>([
  [
    { mode: lkrpV2Modes.DEVICE, sessionId: "session-id" },
    {
      ...shared,
      AuthenticateUseCase: AuthenticateWithDeviceUseCase,
      AddMembersUseCase: AddMembersWithDeviceUseCase,
      RemoveMembersUseCase: RemoveMembersWithDeviceUseCase,
      CloseStreamUseCase: CloseStreamWithDeviceUseCase,
      DeleteTrustchainUseCase: DeleteTrustchainWithDeviceUseCase,
    },
  ],
  [
    {
      mode: lkrpV2Modes.KEYPAIR,
      keyPair: {} as MemberKeyPair,
      rootId: "root-id",
    },
    {
      ...shared,
      AuthenticateUseCase: AuthenticateWithKeyPairUseCase,
      AddMembersUseCase: AddMembersWithKeyPairUseCase,
      RemoveMembersUseCase: RemoveMembersWithKeyPairUseCase,
      CloseStreamUseCase: CloseStreamWithKeyPairUseCase,
      DeleteTrustchainUseCase: DeleteTrustchainWithKeyPairUseCase,
    },
  ],
])("useCasesModule in %o mode", (mode, expected) => {
  const container = makeContainer({
    dmk: {} as DeviceManagementKit,
    applicationId: 16,
    mode,
  });

  it.each(Object.entries(expected))("binds %s", (name, useCase) => {
    expect(
      container.get(useCasesTypes[name as keyof typeof useCasesTypes]),
    ).toBeInstanceOf(useCase);
  });
});
