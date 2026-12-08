import { inject, injectable } from "inversify";

import { type SignMessageDAReturnType } from "@api/app-binder/SignMessageDeviceActionTypes";
import { type MessageOptions } from "@api/model/MessageOptions";
import { BtcLegacyAppBinder } from "@internal/app-binder/BtcLegacyAppBinder";
import { appBinderTypes } from "@internal/app-binder/di/appBinderTypes";

@injectable()
export class SignMessageUseCase {
  private readonly _appBinder: BtcLegacyAppBinder;

  constructor(
    @inject(appBinderTypes.AppBinding)
    appBinder: BtcLegacyAppBinder,
  ) {
    this._appBinder = appBinder;
  }

  execute(
    derivationPath: string,
    message: string | Uint8Array,
    options?: MessageOptions,
  ): SignMessageDAReturnType {
    return this._appBinder.signMessage({
      derivationPath,
      message,
      skipOpenApp: options?.skipOpenApp ?? false,
    });
  }
}
