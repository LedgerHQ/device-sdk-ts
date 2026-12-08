import { injectable } from "inversify";

import { type AcceptMembershipRequestDAReturnType } from "@api/app-binder/AcceptMembershipRequestDeviceActionTypes";
import { type UseCase } from "@internal/use-cases/di/useCasesTypes";
import { notImplementedDeviceAction } from "@internal/use-cases/utils/stubs";

@injectable()
export class AcceptMembershipRequestWithKeyPairUseCase
  implements UseCase<"acceptMembershipRequest">
{
  execute(): AcceptMembershipRequestDAReturnType {
    return notImplementedDeviceAction();
  }
}
