import { inject, injectable } from "inversify";

import { type GetExtendedPublicKeyDAReturnType } from "@api/app-binder/GetExtendedPublicKeyDeviceActionTypes";
import { type ExtendedPublicKeyOptions } from "@api/model/ExtendedPublicKeyOptions";
import { BtcLegacyAppBinder } from "@internal/app-binder/BtcLegacyAppBinder";
import { appBinderTypes } from "@internal/app-binder/di/appBinderTypes";

@injectable()
export class GetExtendedPublicKeyUseCase {
  private readonly _appBinder: BtcLegacyAppBinder;

  constructor(
    @inject(appBinderTypes.AppBinding)
    appBinder: BtcLegacyAppBinder,
  ) {
    this._appBinder = appBinder;
  }

  execute(
    derivationPath: string,
    options?: ExtendedPublicKeyOptions,
  ): GetExtendedPublicKeyDAReturnType {
    return this._appBinder.getExtendedPublicKey({
      derivationPath,
      skipOpenApp: options?.skipOpenApp ?? false,
    });
  }
}
