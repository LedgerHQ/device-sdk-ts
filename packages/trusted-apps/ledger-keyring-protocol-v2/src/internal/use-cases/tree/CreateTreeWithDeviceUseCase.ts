import { injectable } from "inversify";

import { type CreateTreeDAReturnType } from "@api/app-binder/CreateTreeDeviceActionTypes";
import { type UseCase } from "@internal/use-cases/di/useCasesTypes";
import { notImplementedDeviceAction } from "@internal/use-cases/utils/stubs";

@injectable()
export class CreateTreeWithDeviceUseCase implements UseCase<"createTree"> {
  execute(): CreateTreeDAReturnType {
    return notImplementedDeviceAction();
  }
}
