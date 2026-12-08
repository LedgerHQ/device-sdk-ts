import { ContainerModule } from "inversify";

import { type LegacyCoinProfile } from "@api/model/LegacyCoinProfile";
import { BtcLegacyAppBinder } from "@internal/app-binder/BtcLegacyAppBinder";
import { appBinderTypes } from "@internal/app-binder/di/appBinderTypes";
import { SaplingTransactionSerializer } from "@internal/app-binder/task/format/SaplingTransactionSerializer";
import { StandardTransactionSerializer } from "@internal/app-binder/task/format/StandardTransactionSerializer";
import { StandardTrustedInputSerializer } from "@internal/app-binder/task/format/StandardTrustedInputSerializer";
import { GetTrustedInputTask } from "@internal/app-binder/task/GetTrustedInputTask";
import { SignTransactionTask } from "@internal/app-binder/task/SignTransactionTask";
import { externalTypes } from "@internal/externalTypes";

export const appBindingModuleFactory = () =>
  new ContainerModule(({ bind }) => {
    bind(appBinderTypes.AppBinding).to(BtcLegacyAppBinder);
    bind(appBinderTypes.GetTrustedInputTask).to(GetTrustedInputTask);
    bind(appBinderTypes.SignTransactionTask).to(SignTransactionTask);
    bind(appBinderTypes.TrustedInputSerializer).to(
      StandardTrustedInputSerializer,
    );
    bind(appBinderTypes.TransactionSerializer).toDynamicValue((context) =>
      context.get<LegacyCoinProfile<string>>(externalTypes.Profile)
        .transactionFormat === "sapling"
        ? new SaplingTransactionSerializer()
        : new StandardTransactionSerializer(),
    );
  });
