import { injectable } from "inversify";

import { type RemoveMembersDAReturnType } from "@api/app-binder/RemoveMembersDeviceActionTypes";
import { type UseCase } from "@internal/use-cases/di/useCasesTypes";
import { notImplementedDeviceAction } from "@internal/use-cases/utils/notImplemented";

@injectable()
export class RemoveMembersWithKeyPairUseCase
  implements UseCase<"removeMembers">
{
  execute(): RemoveMembersDAReturnType {
    return notImplementedDeviceAction();
  }
}
