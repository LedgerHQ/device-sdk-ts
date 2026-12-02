import {
  DeviceActionStatus,
  type DmkResult,
  DmkResultFactory,
} from "@ledgerhq/device-management-kit";
import { of } from "rxjs";

import { type LKRPV2DAReturnType } from "@api/app-binder/LKRPV2DeviceActionTypes";
import { type LKRPV2Error, LKRPV2NotImplementedError } from "@api/model/Errors";

export const notImplementedDeviceAction = <Output, Step>(): LKRPV2DAReturnType<
  Output,
  Step
> => ({
  observable: of({
    status: DeviceActionStatus.Error,
    error: new LKRPV2NotImplementedError(),
  }),
  cancel: () => undefined,
});

export const notImplementedResult = <Data>(): Promise<
  DmkResult<Data, LKRPV2Error>
> =>
  Promise.resolve(
    DmkResultFactory<Data, LKRPV2Error>({
      error: new LKRPV2NotImplementedError(),
    }),
  );
