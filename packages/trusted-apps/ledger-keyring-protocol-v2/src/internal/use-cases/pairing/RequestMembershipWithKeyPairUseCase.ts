import { injectable } from "inversify";

import { type RequestMembershipDAReturnType } from "@api/app-binder/RequestMembershipDeviceActionTypes";
import { type UseCase } from "@internal/use-cases/di/useCasesTypes";
import { notImplementedDeviceAction } from "@internal/use-cases/utils/stubs";

@injectable()
export class RequestMembershipWithKeyPairUseCase
  implements UseCase<"requestMembership">
{
  execute(): RequestMembershipDAReturnType {
    return notImplementedDeviceAction();
  }
}
