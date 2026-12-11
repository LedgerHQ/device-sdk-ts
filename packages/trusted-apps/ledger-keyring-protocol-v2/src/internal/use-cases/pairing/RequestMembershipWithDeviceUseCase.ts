import { injectable } from "inversify";

import { type RequestMembershipDAReturnType } from "@api/app-binder/RequestMembershipDeviceActionTypes";
import { LKRPV2UnsupportedModeError } from "@api/model/Errors";
import { type UseCase } from "@internal/use-cases/di/useCasesTypes";
import { errorDeviceAction } from "@internal/use-cases/utils/stubs";

// A DEVICE kit has no key pair to add to the tree.
@injectable()
export class RequestMembershipWithDeviceUseCase
  implements UseCase<"requestMembership">
{
  execute(): RequestMembershipDAReturnType {
    return errorDeviceAction(new LKRPV2UnsupportedModeError());
  }
}
