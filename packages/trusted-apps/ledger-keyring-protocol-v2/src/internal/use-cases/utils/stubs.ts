import {
  DeviceActionStatus,
  type DmkResult,
  DmkResultFactory,
} from "@ledgerhq/device-management-kit";
import { of } from "rxjs";

import { type LKRPV2DAReturnType } from "@api/app-binder/LKRPV2DeviceActionTypes";
import { type LKRPV2Error, LKRPV2NotImplementedError } from "@api/model/Errors";

export const errorDeviceAction = <Output, Step>(
  error: LKRPV2Error,
): LKRPV2DAReturnType<Output, Step> => ({
  observable: of({ status: DeviceActionStatus.Error, error }),
  cancel: () => undefined,
});

export const notImplementedDeviceAction = <Output, Step>() =>
  errorDeviceAction<Output, Step>(new LKRPV2NotImplementedError());

export const errorResult = <Data>(
  error: LKRPV2Error,
): Promise<DmkResult<Data, LKRPV2Error>> =>
  Promise.resolve(DmkResultFactory<Data, LKRPV2Error>({ error }));

export const notImplementedResult = <Data>() =>
  errorResult<Data>(new LKRPV2NotImplementedError());
