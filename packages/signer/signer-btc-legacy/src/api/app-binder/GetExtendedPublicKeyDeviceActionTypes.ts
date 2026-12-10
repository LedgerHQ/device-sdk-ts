import {
  type CommandErrorResult,
  type ExecuteDeviceActionReturnType,
  type OpenAppDAError,
  type OpenAppDARequiredInteraction,
  type UserInteractionRequired,
} from "@ledgerhq/device-management-kit";

import { type BtcLegacyErrorCodes } from "@api/model/BtcLegacyErrorCodes";
import { type GetExtendedPublicKeyTaskData } from "@internal/app-binder/task/GetExtendedPublicKeyTask";

export type GetExtendedPublicKeyDAOutput = GetExtendedPublicKeyTaskData;

export type GetExtendedPublicKeyDAError =
  | OpenAppDAError
  | CommandErrorResult<BtcLegacyErrorCodes>["error"];

export type GetExtendedPublicKeyDAIntermediateValue = {
  readonly requiredUserInteraction:
    | OpenAppDARequiredInteraction
    | UserInteractionRequired.None;
};

export type GetExtendedPublicKeyDAReturnType = ExecuteDeviceActionReturnType<
  GetExtendedPublicKeyDAOutput,
  GetExtendedPublicKeyDAError,
  GetExtendedPublicKeyDAIntermediateValue
>;
