import { injectable } from "inversify";

import { type DeleteTrustchainDAReturnType } from "@api/app-binder/DeleteTrustchainDeviceActionTypes";
import { type UseCase } from "@internal/use-cases/di/useCasesTypes";
import { notImplementedDeviceAction } from "@internal/use-cases/utils/notImplemented";

@injectable()
export class DeleteTrustchainWithKeyPairUseCase
  implements UseCase<"deleteTrustchain">
{
  execute(): DeleteTrustchainDAReturnType {
    return notImplementedDeviceAction();
  }
}
