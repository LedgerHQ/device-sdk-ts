import { injectable } from "inversify";

import { type GetMembersDAReturnType } from "@api/app-binder/GetMembersDeviceActionTypes";
import { type UseCase } from "@internal/use-cases/di/useCasesTypes";
import { notImplementedDeviceAction } from "@internal/use-cases/utils/stubs";

@injectable()
export class GetMembersWithKeyPairUseCase implements UseCase<"getMembers"> {
  execute(): GetMembersDAReturnType {
    return notImplementedDeviceAction();
  }
}
