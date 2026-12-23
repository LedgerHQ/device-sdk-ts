import { type DeviceManagementKit } from "@ledgerhq/device-management-kit";
import { Container } from "inversify";

import {
  type LKRPV2Config,
  type LKRPV2Mode,
  lkrpV2Modes,
} from "@api/LedgerKeyringProtocolV2Builder";
import { type SecureKeyStore } from "@api/SecureKeyStore";

import { treeModuleFactory } from "./tree/di/treeModule";
import { useCasesModuleFactory } from "./use-cases/di/useCasesModule";
import { externalTypes } from "./externalTypes";

export type MakeContainerProps = {
  config: LKRPV2Config;
  secureKeyStore?: SecureKeyStore;
  mode: LKRPV2Mode;
};

export const makeContainer = ({
  config,
  secureKeyStore,
  mode,
}: MakeContainerProps) => {
  const container = new Container();

  container.bind(externalTypes.Config).toConstantValue(config);
  container.bind(externalTypes.SecureKeyStore).toConstantValue(secureKeyStore);
  container.bind<LKRPV2Mode>(externalTypes.Mode).toConstantValue(mode);
  if (mode.mode === lkrpV2Modes.DEVICE) {
    container
      .bind<DeviceManagementKit>(externalTypes.Dmk)
      .toConstantValue(mode.dmk);
  }

  container.loadSync(
    treeModuleFactory(
      mode.mode === lkrpV2Modes.KEYPAIR ? mode.rootId : undefined,
    ),
    useCasesModuleFactory(mode.mode),
  );

  return container;
};
