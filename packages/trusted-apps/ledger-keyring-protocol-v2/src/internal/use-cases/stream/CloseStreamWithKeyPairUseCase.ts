import { injectable } from "inversify";

import { type CloseStreamDAReturnType } from "@api/app-binder/CloseStreamDeviceActionTypes";
import { type UseCase } from "@internal/use-cases/di/useCasesTypes";
import { notImplementedDeviceAction } from "@internal/use-cases/utils/notImplemented";

@injectable()
export class CloseStreamWithKeyPairUseCase implements UseCase<"closeStream"> {
  execute(): CloseStreamDAReturnType {
    return notImplementedDeviceAction();
  }
}
