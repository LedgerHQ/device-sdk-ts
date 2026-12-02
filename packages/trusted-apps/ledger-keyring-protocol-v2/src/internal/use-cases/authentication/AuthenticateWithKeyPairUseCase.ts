import { injectable } from "inversify";

import { type AuthenticateDAReturnType } from "@api/app-binder/AuthenticateDeviceActionTypes";
import { type UseCase } from "@internal/use-cases/di/useCasesTypes";
import { notImplementedDeviceAction } from "@internal/use-cases/utils/notImplemented";

@injectable()
export class AuthenticateWithKeyPairUseCase implements UseCase<"authenticate"> {
  execute(): AuthenticateDAReturnType {
    return notImplementedDeviceAction();
  }
}
