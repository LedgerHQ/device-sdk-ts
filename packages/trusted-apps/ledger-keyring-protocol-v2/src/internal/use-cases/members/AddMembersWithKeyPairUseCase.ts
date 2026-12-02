import { injectable } from "inversify";

import { type AddMembersDAReturnType } from "@api/app-binder/AddMembersDeviceActionTypes";
import { type UseCase } from "@internal/use-cases/di/useCasesTypes";
import { notImplementedDeviceAction } from "@internal/use-cases/utils/notImplemented";

@injectable()
export class AddMembersWithKeyPairUseCase implements UseCase<"addMembers"> {
  execute(): AddMembersDAReturnType {
    return notImplementedDeviceAction();
  }
}
