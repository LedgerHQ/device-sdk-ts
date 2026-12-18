import { injectable } from "inversify";

import { type CreateTreeDAReturnType } from "@api/app-binder/CreateTreeDeviceActionTypes";
import { LKRPV2UnsupportedModeError } from "@api/model/Errors";
import { type UseCase } from "@internal/use-cases/di/useCasesTypes";
import { errorDeviceAction } from "@internal/use-cases/utils/stubs";

// The key pair mode is built with an existing rootId.
@injectable()
export class CreateTreeWithKeyPairUseCase implements UseCase<"createTree"> {
  execute(): CreateTreeDAReturnType {
    return errorDeviceAction(new LKRPV2UnsupportedModeError());
  }
}
