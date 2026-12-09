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
import { GetEncryptionKeyWithDeviceUseCase } from "@internal/use-cases/encryption/GetEncryptionKeyWithDeviceUseCase";
import { GetEncryptionKeyWithKeyPairUseCase } from "@internal/use-cases/encryption/GetEncryptionKeyWithKeyPairUseCase";
import { AddMembersWithDeviceUseCase } from "@internal/use-cases/members/AddMembersWithDeviceUseCase";
import { AddMembersWithKeyPairUseCase } from "@internal/use-cases/members/AddMembersWithKeyPairUseCase";
import { GetMembersWithDeviceUseCase } from "@internal/use-cases/members/GetMembersWithDeviceUseCase";
import { GetMembersWithKeyPairUseCase } from "@internal/use-cases/members/GetMembersWithKeyPairUseCase";
import { RemoveMembersWithDeviceUseCase } from "@internal/use-cases/members/RemoveMembersWithDeviceUseCase";
import { RemoveMembersWithKeyPairUseCase } from "@internal/use-cases/members/RemoveMembersWithKeyPairUseCase";
import { CloseStreamWithDeviceUseCase } from "@internal/use-cases/stream/CloseStreamWithDeviceUseCase";
import { CloseStreamWithKeyPairUseCase } from "@internal/use-cases/stream/CloseStreamWithKeyPairUseCase";
import { CreateTrustchainWithDeviceUseCase } from "@internal/use-cases/trustchain/CreateTrustchainWithDeviceUseCase";
import { CreateTrustchainWithKeyPairUseCase } from "@internal/use-cases/trustchain/CreateTrustchainWithKeyPairUseCase";
import { DeleteTrustchainWithDeviceUseCase } from "@internal/use-cases/trustchain/DeleteTrustchainWithDeviceUseCase";
import { DeleteTrustchainWithKeyPairUseCase } from "@internal/use-cases/trustchain/DeleteTrustchainWithKeyPairUseCase";

import { useCasesTypes } from "./useCasesTypes";

describe.each<[LKRPV2Mode, Record<keyof typeof useCasesTypes, unknown>]>([
  [
    {
      mode: lkrpV2Modes.DEVICE,
      dmk: {} as DeviceManagementKit,
      sessionId: "session-id",
    },
    {
      AuthenticateUseCase: AuthenticateWithDeviceUseCase,
      CreateTrustchainUseCase: CreateTrustchainWithDeviceUseCase,
      AddMembersUseCase: AddMembersWithDeviceUseCase,
      RemoveMembersUseCase: RemoveMembersWithDeviceUseCase,
      CloseStreamUseCase: CloseStreamWithDeviceUseCase,
      GetMembersUseCase: GetMembersWithDeviceUseCase,
      GetEncryptionKeyUseCase: GetEncryptionKeyWithDeviceUseCase,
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
      AuthenticateUseCase: AuthenticateWithKeyPairUseCase,
      CreateTrustchainUseCase: CreateTrustchainWithKeyPairUseCase,
      AddMembersUseCase: AddMembersWithKeyPairUseCase,
      RemoveMembersUseCase: RemoveMembersWithKeyPairUseCase,
      CloseStreamUseCase: CloseStreamWithKeyPairUseCase,
      GetMembersUseCase: GetMembersWithKeyPairUseCase,
      GetEncryptionKeyUseCase: GetEncryptionKeyWithKeyPairUseCase,
      DeleteTrustchainUseCase: DeleteTrustchainWithKeyPairUseCase,
    },
  ],
])("useCasesModule in %o mode", (mode, expected) => {
  const container = makeContainer({
    config: { baseUrl: "https://lkrp.example", apiKey: "api-key" },
    mode,
  });

  it.each(Object.entries(expected))("binds %s", (name, useCase) => {
    expect(
      container.get(useCasesTypes[name as keyof typeof useCasesTypes]),
    ).toBeInstanceOf(useCase);
  });
});
