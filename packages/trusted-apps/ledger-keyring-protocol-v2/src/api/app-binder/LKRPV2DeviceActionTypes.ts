import {
  type ExecuteDeviceActionReturnType,
  type UserInteractionRequired,
} from "@ledgerhq/device-management-kit";

import { type LKRPV2Error } from "@api/model/Errors";

export type LKRPV2DARequiredInteraction =
  | UserInteractionRequired.None
  | UserInteractionRequired.UnlockDevice;

export type LKRPV2DAIntermediateValue<Step> = {
  readonly requiredUserInteraction: LKRPV2DARequiredInteraction;
  readonly step?: Step;
};

export type LKRPV2DAReturnType<Output, Step> = ExecuteDeviceActionReturnType<
  Output,
  LKRPV2Error,
  LKRPV2DAIntermediateValue<Step>
>;
