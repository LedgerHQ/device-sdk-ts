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
import { AcceptMembershipRequestWithDeviceUseCase } from "@internal/use-cases/pairing/AcceptMembershipRequestWithDeviceUseCase";
import { AcceptMembershipRequestWithKeyPairUseCase } from "@internal/use-cases/pairing/AcceptMembershipRequestWithKeyPairUseCase";
import { RequestMembershipWithDeviceUseCase } from "@internal/use-cases/pairing/RequestMembershipWithDeviceUseCase";
import { RequestMembershipWithKeyPairUseCase } from "@internal/use-cases/pairing/RequestMembershipWithKeyPairUseCase";
import { CloseStreamWithDeviceUseCase } from "@internal/use-cases/stream/CloseStreamWithDeviceUseCase";
import { CloseStreamWithKeyPairUseCase } from "@internal/use-cases/stream/CloseStreamWithKeyPairUseCase";
import { CreateTreeWithDeviceUseCase } from "@internal/use-cases/tree/CreateTreeWithDeviceUseCase";
import { CreateTreeWithKeyPairUseCase } from "@internal/use-cases/tree/CreateTreeWithKeyPairUseCase";
import { DeleteTreeWithDeviceUseCase } from "@internal/use-cases/tree/DeleteTreeWithDeviceUseCase";
import { DeleteTreeWithKeyPairUseCase } from "@internal/use-cases/tree/DeleteTreeWithKeyPairUseCase";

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
      CreateTreeUseCase: CreateTreeWithDeviceUseCase,
      AddMembersUseCase: AddMembersWithDeviceUseCase,
      RemoveMembersUseCase: RemoveMembersWithDeviceUseCase,
      CloseStreamUseCase: CloseStreamWithDeviceUseCase,
      GetMembersUseCase: GetMembersWithDeviceUseCase,
      GetEncryptionKeyUseCase: GetEncryptionKeyWithDeviceUseCase,
      DeleteTreeUseCase: DeleteTreeWithDeviceUseCase,
      RequestMembershipUseCase: RequestMembershipWithDeviceUseCase,
      AcceptMembershipRequestUseCase: AcceptMembershipRequestWithDeviceUseCase,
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
      CreateTreeUseCase: CreateTreeWithKeyPairUseCase,
      AddMembersUseCase: AddMembersWithKeyPairUseCase,
      RemoveMembersUseCase: RemoveMembersWithKeyPairUseCase,
      CloseStreamUseCase: CloseStreamWithKeyPairUseCase,
      GetMembersUseCase: GetMembersWithKeyPairUseCase,
      GetEncryptionKeyUseCase: GetEncryptionKeyWithKeyPairUseCase,
      DeleteTreeUseCase: DeleteTreeWithKeyPairUseCase,
      RequestMembershipUseCase: RequestMembershipWithKeyPairUseCase,
      AcceptMembershipRequestUseCase: AcceptMembershipRequestWithKeyPairUseCase,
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
