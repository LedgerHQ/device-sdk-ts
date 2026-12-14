import {
  type DeviceManagementKit,
  type DeviceSessionId,
} from "@ledgerhq/device-management-kit";
import { Container } from "inversify";

import { LITECOIN_PROFILE } from "@api/profiles/litecoinProfile";
import { BtcLegacyAppBinder } from "@internal/app-binder/BtcLegacyAppBinder";
import { appBinderTypes } from "@internal/app-binder/di/appBinderTypes";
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
});
