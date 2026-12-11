import { inject, injectable } from "inversify";

import { type AcceptMembershipRequestDAReturnType } from "@api/app-binder/AcceptMembershipRequestDeviceActionTypes";
import { LKRPV2TreeNotFoundError } from "@api/model/Errors";
import { treeTypes } from "@internal/tree/di/treeTypes";
import { type RootIdStore } from "@internal/tree/model/RootIdStore";
import { type UseCase } from "@internal/use-cases/di/useCasesTypes";
import {
  errorDeviceAction,
  notImplementedDeviceAction,
} from "@internal/use-cases/utils/stubs";

@injectable()
export class AcceptMembershipRequestWithKeyPairUseCase
  implements UseCase<"acceptMembershipRequest">
{
  constructor(
    @inject(treeTypes.RootIdStore)
    private readonly rootIdStore: RootIdStore,
  ) {}

  execute(): AcceptMembershipRequestDAReturnType {
    if (!this.rootIdStore.get()) {
      return errorDeviceAction(new LKRPV2TreeNotFoundError());
    }
    return notImplementedDeviceAction();
  }
}
