import {
  type DeviceManagementKit,
  type DeviceSessionId,
} from "@ledgerhq/device-management-kit";
import { Container } from "inversify";

import { KOMODO_PROFILE } from "@api/profiles/komodoProfile";
import { LITECOIN_PROFILE } from "@api/profiles/litecoinProfile";
import { BtcLegacyAppBinder } from "@internal/app-binder/BtcLegacyAppBinder";
import { appBinderTypes } from "@internal/app-binder/di/appBinderTypes";
import { SaplingTransactionSerializer } from "@internal/app-binder/task/format/SaplingTransactionSerializer";
import { StandardTransactionSerializer } from "@internal/app-binder/task/format/StandardTransactionSerializer";
import { StandardTrustedInputSerializer } from "@internal/app-binder/task/format/StandardTrustedInputSerializer";
import { SignTransactionTask } from "@internal/app-binder/task/SignTransactionTask";
import { externalTypes } from "@internal/externalTypes";

import { appBindingModuleFactory } from "./appBinderModule";

describe("appBindingModuleFactory", () => {
  let container: Container;

  beforeEach(() => {
    container = new Container();
    container
      .bind(externalTypes.Dmk)
      .toConstantValue({} as DeviceManagementKit);
    container
      .bind(externalTypes.SessionId)
      .toConstantValue("session-id" as DeviceSessionId);
    container.bind(externalTypes.Profile).toConstantValue(LITECOIN_PROFILE);
    container.bind(externalTypes.DmkLoggerFactory).toConstantValue(vi.fn());
    container.loadSync(appBindingModuleFactory());
  });

  it("should bind the app binder", () => {
    expect(container.get(appBinderTypes.AppBinding)).toBeInstanceOf(
      BtcLegacyAppBinder,
    );
  });

  it("should bind the signing task", () => {
    expect(container.get(appBinderTypes.SignTransactionTask)).toBeInstanceOf(
      SignTransactionTask,
    );
  });

  it("should bind the standard format", () => {
    expect(container.get(appBinderTypes.TrustedInputSerializer)).toBeInstanceOf(
      StandardTrustedInputSerializer,
    );
    expect(container.get(appBinderTypes.TransactionSerializer)).toBeInstanceOf(
      StandardTransactionSerializer,
    );
  });

  it("should bind the sapling format for a profile in that format", () => {
    container.rebindSync(externalTypes.Profile).toConstantValue(KOMODO_PROFILE);

    expect(container.get(appBinderTypes.TransactionSerializer)).toBeInstanceOf(
      SaplingTransactionSerializer,
    );
  });
});
