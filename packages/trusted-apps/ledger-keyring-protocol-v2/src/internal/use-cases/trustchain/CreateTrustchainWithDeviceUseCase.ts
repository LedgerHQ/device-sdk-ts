import { injectable } from "inversify";

import { type CreateTrustchainDAReturnType } from "@api/app-binder/CreateTrustchainDeviceActionTypes";
import { type UseCase } from "@internal/use-cases/di/useCasesTypes";
import { notImplementedDeviceAction } from "@internal/use-cases/utils/stubs";

@injectable()
export class CreateTrustchainWithDeviceUseCase
  implements UseCase<"createTrustchain">
{
  execute(): CreateTrustchainDAReturnType {
    return notImplementedDeviceAction();
  }
}
