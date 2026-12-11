import { injectable } from "inversify";

import { type AcceptMembershipRequestDAReturnType } from "@api/app-binder/AcceptMembershipRequestDeviceActionTypes";
import { LKRPV2UnsupportedModeError } from "@api/model/Errors";
import { type UseCase } from "@internal/use-cases/di/useCasesTypes";
import { errorDeviceAction } from "@internal/use-cases/utils/stubs";

// The pairing runs without the Ledger device: the approver signs with its key pair.
@injectable()
export class AcceptMembershipRequestWithDeviceUseCase
  implements UseCase<"acceptMembershipRequest">
{
  execute(): AcceptMembershipRequestDAReturnType {
    return errorDeviceAction(new LKRPV2UnsupportedModeError());
  }
}
