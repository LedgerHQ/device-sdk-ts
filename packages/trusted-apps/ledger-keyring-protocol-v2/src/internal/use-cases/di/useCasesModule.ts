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
import { CloseStreamWithDeviceUseCase } from "@internal/use-cases/stream/CloseStreamWithDeviceUseCase";
import { CloseStreamWithKeyPairUseCase } from "@internal/use-cases/stream/CloseStreamWithKeyPairUseCase";
import { CreateTrustchainWithDeviceUseCase } from "@internal/use-cases/trustchain/CreateTrustchainWithDeviceUseCase";
import { CreateTrustchainWithKeyPairUseCase } from "@internal/use-cases/trustchain/CreateTrustchainWithKeyPairUseCase";
import { DeleteTrustchainWithDeviceUseCase } from "@internal/use-cases/trustchain/DeleteTrustchainWithDeviceUseCase";
import { DeleteTrustchainWithKeyPairUseCase } from "@internal/use-cases/trustchain/DeleteTrustchainWithKeyPairUseCase";

import { useCasesTypes } from "./useCasesTypes";

export const useCasesModuleFactory = (mode: LKRPV2Mode["mode"]) =>
  new ContainerModule(({ bind }) => {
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
      bind(useCasesTypes.GetMembersUseCase).to(GetMembersWithDeviceUseCase);
      bind(useCasesTypes.GetEncryptionKeyUseCase).to(
        GetEncryptionKeyWithDeviceUseCase,
      );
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
      bind(useCasesTypes.GetMembersUseCase).to(GetMembersWithKeyPairUseCase);
      bind(useCasesTypes.GetEncryptionKeyUseCase).to(
        GetEncryptionKeyWithKeyPairUseCase,
      );
      bind(useCasesTypes.DeleteTrustchainUseCase).to(
        DeleteTrustchainWithKeyPairUseCase,
      );
    }
  });
