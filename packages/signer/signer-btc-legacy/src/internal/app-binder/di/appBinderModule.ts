import { ContainerModule } from "inversify";

import { BtcLegacyAppBinder } from "@internal/app-binder/BtcLegacyAppBinder";
import { appBinderTypes } from "@internal/app-binder/di/appBinderTypes";
import { SignTransactionTask } from "@internal/app-binder/task/SignTransactionTask";

export const appBindingModuleFactory = () =>
  new ContainerModule(({ bind }) => {
    bind(appBinderTypes.AppBinding).to(BtcLegacyAppBinder);
    bind(appBinderTypes.SignTransactionTask).to(SignTransactionTask);
  });
