import { ContainerModule } from "inversify";

import {
  type LKRPV2Mode,
  lkrpV2Modes,
} from "@api/LedgerKeyringProtocolV2Builder";
import { AuthenticateWithDeviceUseCase } from "@internal/use-cases/authentication/AuthenticateWithDeviceUseCase";
import { AuthenticateWithKeyPairUseCase } from "@internal/use-cases/authentication/AuthenticateWithKeyPairUseCase";
import { GetEncryptionKeyUseCase } from "@internal/use-cases/encryption/GetEncryptionKeyUseCase";
import { AddMembersWithDeviceUseCase } from "@internal/use-cases/members/AddMembersWithDeviceUseCase";
import { AddMembersWithKeyPairUseCase } from "@internal/use-cases/members/AddMembersWithKeyPairUseCase";
import { GetMembersUseCase } from "@internal/use-cases/members/GetMembersUseCase";
import { RemoveMembersWithDeviceUseCase } from "@internal/use-cases/members/RemoveMembersWithDeviceUseCase";
import { RemoveMembersWithKeyPairUseCase } from "@internal/use-cases/members/RemoveMembersWithKeyPairUseCase";
import { CloseStreamWithDeviceUseCase } from "@internal/use-cases/stream/CloseStreamWithDeviceUseCase";
import { CloseStreamWithKeyPairUseCase } from "@internal/use-cases/stream/CloseStreamWithKeyPairUseCase";
import { CreateTrustchainWithDeviceUseCase } from "@internal/use-cases/trustchain/CreateTrustchainWithDeviceUseCase";
import { CreateTrustchainWithKeyPairUseCase } from "@internal/use-cases/trustchain/CreateTrustchainWithKeyPairUseCase";
import { DeleteTrustchainWithDeviceUseCase } from "@internal/use-cases/trustchain/DeleteTrustchainWithDeviceUseCase";
import { DeleteTrustchainWithKeyPairUseCase } from "@internal/use-cases/trustchain/DeleteTrustchainWithKeyPairUseCase";

import { useCasesTypes } from "./useCasesTypes";

export const useCasesModuleFactory = (mode: LKRPV2Mode["mode"]) =>
  new ContainerModule(({ bind }) => {
    bind(useCasesTypes.GetMembersUseCase).to(GetMembersUseCase);
    bind(useCasesTypes.GetEncryptionKeyUseCase).to(GetEncryptionKeyUseCase);

    if (mode === lkrpV2Modes.DEVICE) {
      bind(useCasesTypes.AuthenticateUseCase).to(AuthenticateWithDeviceUseCase);
      bind(useCasesTypes.CreateTrustchainUseCase).to(
        CreateTrustchainWithDeviceUseCase,
      );
      bind(useCasesTypes.AddMembersUseCase).to(AddMembersWithDeviceUseCase);
      bind(useCasesTypes.RemoveMembersUseCase).to(
        RemoveMembersWithDeviceUseCase,
      );
      bind(useCasesTypes.CloseStreamUseCase).to(CloseStreamWithDeviceUseCase);
      bind(useCasesTypes.DeleteTrustchainUseCase).to(
        DeleteTrustchainWithDeviceUseCase,
      );
    } else {
      bind(useCasesTypes.AuthenticateUseCase).to(
        AuthenticateWithKeyPairUseCase,
      );
      bind(useCasesTypes.CreateTrustchainUseCase).to(
        CreateTrustchainWithKeyPairUseCase,
      );
      bind(useCasesTypes.AddMembersUseCase).to(AddMembersWithKeyPairUseCase);
      bind(useCasesTypes.RemoveMembersUseCase).to(
        RemoveMembersWithKeyPairUseCase,
      );
      bind(useCasesTypes.CloseStreamUseCase).to(CloseStreamWithKeyPairUseCase);
      bind(useCasesTypes.DeleteTrustchainUseCase).to(
        DeleteTrustchainWithKeyPairUseCase,
      );
    }
  });
