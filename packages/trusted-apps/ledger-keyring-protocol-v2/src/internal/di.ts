import { type DeviceManagementKit } from "@ledgerhq/device-management-kit";
import { Container } from "inversify";

import {
  type LKRPV2Config,
  type LKRPV2Mode,
} from "@api/LedgerKeyringProtocolV2Builder";
import { type SecureKeyStore } from "@api/SecureKeyStore";

import { useCasesModuleFactory } from "./use-cases/di/useCasesModule";
import { externalTypes } from "./externalTypes";

export type MakeContainerProps = {
  dmk: DeviceManagementKit;
  applicationId: number;
  config?: LKRPV2Config;
  secureKeyStore?: SecureKeyStore;
  mode: LKRPV2Mode;
};

export const makeContainer = ({
  dmk,
  applicationId,
  config,
  secureKeyStore,
  mode,
}: MakeContainerProps) => {
  const container = new Container();

  container.bind<DeviceManagementKit>(externalTypes.Dmk).toConstantValue(dmk);
  container.bind(externalTypes.ApplicationId).toConstantValue(applicationId);
  container.bind(externalTypes.Config).toConstantValue(config);
  container.bind(externalTypes.SecureKeyStore).toConstantValue(secureKeyStore);
  container.bind<LKRPV2Mode>(externalTypes.Mode).toConstantValue(mode);

  container.loadSync(useCasesModuleFactory(mode.mode));

  return container;
};
