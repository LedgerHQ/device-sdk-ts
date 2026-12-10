import {
  type CommandErrorResult,
  type ExecuteDeviceActionReturnType,
  type OpenAppDAError,
  type OpenAppDARequiredInteraction,
  type UserInteractionRequired,
} from "@ledgerhq/device-management-kit";

import { type BtcLegacyErrorCodes } from "@api/model/BtcLegacyErrorCodes";
import { type Signature } from "@api/model/Signature";

export type SignMessageDAOutput = Signature;

export type SignMessageDAError =
  | OpenAppDAError
  | CommandErrorResult<BtcLegacyErrorCodes>["error"];

export type SignMessageDAIntermediateValue = {
  readonly requiredUserInteraction:
    | OpenAppDARequiredInteraction
    | UserInteractionRequired.SignPersonalMessage;
};

export type SignMessageDAReturnType = ExecuteDeviceActionReturnType<
  SignMessageDAOutput,
  SignMessageDAError,
  SignMessageDAIntermediateValue
>;
