import { injectable } from "inversify";

import { type DeleteTreeDAReturnType } from "@api/app-binder/DeleteTreeDeviceActionTypes";
import { type UseCase } from "@internal/use-cases/di/useCasesTypes";
import { notImplementedDeviceAction } from "@internal/use-cases/utils/stubs";

@injectable()
export class DeleteTreeWithKeyPairUseCase implements UseCase<"deleteTree"> {
  execute(): DeleteTreeDAReturnType {
    return notImplementedDeviceAction();
  }
}
