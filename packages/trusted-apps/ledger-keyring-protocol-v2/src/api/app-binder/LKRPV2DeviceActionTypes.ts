import {
  type ExecuteDeviceActionReturnType,
  type UserInteractionRequired,
} from "@ledgerhq/device-management-kit";

import { type LKRPV2Error } from "@api/model/Errors";

export type LKRPV2DARequiredInteraction =
  | UserInteractionRequired.None
  | UserInteractionRequired.UnlockDevice;

/**
 * `State` is the union of the states of an interactive device action, each
 * with its own `step` and data. The other device actions only have a `step`.
 */
export type LKRPV2DAState<Step> = {
  readonly step?: Step;
};

export type LKRPV2DAIntermediateValue<
  Step,
  State extends LKRPV2DAState<Step> = LKRPV2DAState<Step>,
> = {
  readonly requiredUserInteraction: LKRPV2DARequiredInteraction;
} & State;

export type LKRPV2DAReturnType<
  Output,
  Step,
  State extends LKRPV2DAState<Step> = LKRPV2DAState<Step>,
> = ExecuteDeviceActionReturnType<
  Output,
  LKRPV2Error,
  LKRPV2DAIntermediateValue<Step, State>
>;
