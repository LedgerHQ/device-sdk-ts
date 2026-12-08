import {
  type CommandErrorResult,
  type ExecuteDeviceActionReturnType,
  type OpenAppDAError,
  type OpenAppDARequiredInteraction,
  type UserInteractionRequired,
} from "@ledgerhq/device-management-kit";

import { type Signature } from "@api/model/Signature";
import { type BtcLegacyErrorCodes } from "@internal/app-binder/command/utils/btcLegacyApplicationErrors";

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
