import { injectable } from "inversify";

import { type CreateTrustchainDAReturnType } from "@api/app-binder/CreateTrustchainDeviceActionTypes";
import { LKRPV2UnsupportedModeError } from "@api/model/Errors";
import { type UseCase } from "@internal/use-cases/di/useCasesTypes";
import { errorDeviceAction } from "@internal/use-cases/utils/stubs";

// The key pair mode is built with an existing rootId.
@injectable()
export class CreateTrustchainWithKeyPairUseCase
  implements UseCase<"createTrustchain">
{
  execute(): CreateTrustchainDAReturnType {
    return errorDeviceAction(new LKRPV2UnsupportedModeError());
  }
}
