import { ContainerModule } from "inversify";

import {
  type LKRPV2Mode,
  lkrpV2Modes,
} from "@api/LedgerKeyringProtocolV2Builder";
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

export const useCasesModuleFactory = (mode: LKRPV2Mode["mode"]) =>
  new ContainerModule(({ bind }) => {
    if (mode === lkrpV2Modes.DEVICE) {
      bind(useCasesTypes.AuthenticateUseCase).to(AuthenticateWithDeviceUseCase);
      bind(useCasesTypes.CreateTreeUseCase).to(CreateTreeWithDeviceUseCase);
      bind(useCasesTypes.AddMembersUseCase).to(AddMembersWithDeviceUseCase);
      bind(useCasesTypes.RemoveMembersUseCase).to(
        RemoveMembersWithDeviceUseCase,
      );
      bind(useCasesTypes.CloseStreamUseCase).to(CloseStreamWithDeviceUseCase);
      bind(useCasesTypes.GetMembersUseCase).to(GetMembersWithDeviceUseCase);
      bind(useCasesTypes.GetEncryptionKeyUseCase).to(
        GetEncryptionKeyWithDeviceUseCase,
      );
      bind(useCasesTypes.DeleteTreeUseCase).to(DeleteTreeWithDeviceUseCase);
      bind(useCasesTypes.RequestMembershipUseCase).to(
        RequestMembershipWithDeviceUseCase,
      );
      bind(useCasesTypes.AcceptMembershipRequestUseCase).to(
        AcceptMembershipRequestWithDeviceUseCase,
      );
    } else {
      bind(useCasesTypes.AuthenticateUseCase).to(
        AuthenticateWithKeyPairUseCase,
      );
      bind(useCasesTypes.CreateTreeUseCase).to(CreateTreeWithKeyPairUseCase);
      bind(useCasesTypes.AddMembersUseCase).to(AddMembersWithKeyPairUseCase);
      bind(useCasesTypes.RemoveMembersUseCase).to(
        RemoveMembersWithKeyPairUseCase,
      );
      bind(useCasesTypes.CloseStreamUseCase).to(CloseStreamWithKeyPairUseCase);
      bind(useCasesTypes.GetMembersUseCase).to(GetMembersWithKeyPairUseCase);
      bind(useCasesTypes.GetEncryptionKeyUseCase).to(
        GetEncryptionKeyWithKeyPairUseCase,
      );
      bind(useCasesTypes.DeleteTreeUseCase).to(DeleteTreeWithKeyPairUseCase);
      bind(useCasesTypes.RequestMembershipUseCase).to(
        RequestMembershipWithKeyPairUseCase,
      );
      bind(useCasesTypes.AcceptMembershipRequestUseCase).to(
        AcceptMembershipRequestWithKeyPairUseCase,
      );
    }
  });
