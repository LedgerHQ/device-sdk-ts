import { inject, injectable } from "inversify";

import { type RemoveMembersDAReturnType } from "@api/app-binder/RemoveMembersDeviceActionTypes";
import { LKRPV2TreeNotFoundError } from "@api/model/Errors";
import { treeTypes } from "@internal/tree/di/treeTypes";
import { type RootIdStore } from "@internal/tree/model/RootIdStore";
import { type UseCase } from "@internal/use-cases/di/useCasesTypes";
import {
  errorDeviceAction,
  notImplementedDeviceAction,
} from "@internal/use-cases/utils/stubs";

@injectable()
export class RemoveMembersWithKeyPairUseCase
  implements UseCase<"removeMembers">
{
  constructor(
    @inject(treeTypes.RootIdStore)
    private readonly rootIdStore: RootIdStore,
  ) {}

  execute(): RemoveMembersDAReturnType {
    if (!this.rootIdStore.get()) {
      return errorDeviceAction(new LKRPV2TreeNotFoundError());
    }
    return notImplementedDeviceAction();
  }
}
