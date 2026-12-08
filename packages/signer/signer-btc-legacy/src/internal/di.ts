import {
  type DeviceManagementKit,
  type DeviceSessionId,
  type LoggerPublisherService,
} from "@ledgerhq/device-management-kit";
import { Container } from "inversify";

import { type LegacyCoinProfile } from "@api/model/LegacyCoinProfile";
import { addressModuleFactory } from "@internal/address/di/addressModule";
import { appBindingModuleFactory } from "@internal/app-binder/di/appBinderModule";
import { externalTypes } from "@internal/externalTypes";
import { messageModuleFactory } from "@internal/message/di/messageModule";
import { transactionModuleFactory } from "@internal/transaction/di/transactionModule";

type MakeContainerProps<ErrorCodes extends string> = {
  dmk: DeviceManagementKit;
  sessionId: DeviceSessionId;
  profile: LegacyCoinProfile<ErrorCodes>;
};

export const makeContainer = <ErrorCodes extends string>({
  dmk,
  sessionId,
  profile,
}: MakeContainerProps<ErrorCodes>) => {
  const container = new Container();

  container.bind<DeviceManagementKit>(externalTypes.Dmk).toConstantValue(dmk);
  container
    .bind<DeviceSessionId>(externalTypes.SessionId)
    .toConstantValue(sessionId);
  container
    .bind<LegacyCoinProfile<ErrorCodes>>(externalTypes.Profile)
    .toConstantValue(profile);
  container
    .bind<
      (tag: string) => LoggerPublisherService
    >(externalTypes.DmkLoggerFactory)
    .toConstantValue((tag: string) =>
      dmk.getLoggerFactory()(["SignerBtcLegacy", tag]),
    );

  container.loadSync(
    appBindingModuleFactory(),
    addressModuleFactory(),
    transactionModuleFactory(),
    messageModuleFactory(),
  );

  return container;
};
