import {
  type CommandErrorResult,
  type ExecuteDeviceActionReturnType,
  type OpenAppDAError,
  type OpenAppDARequiredInteraction,
  type UserInteractionRequired,
} from "@ledgerhq/device-management-kit";

import { type Signature } from "@api/model/Signature";

export type SignMessageDAOutput = Signature;

export type SignMessageDAError<ErrorCodes extends string> =
  | OpenAppDAError
  | CommandErrorResult<ErrorCodes>["error"];

export type SignMessageDAIntermediateValue = {
  readonly requiredUserInteraction:
    | OpenAppDARequiredInteraction
    | UserInteractionRequired.SignPersonalMessage;
};

export type SignMessageDAReturnType<ErrorCodes extends string> =
  ExecuteDeviceActionReturnType<
    SignMessageDAOutput,
    SignMessageDAError<ErrorCodes>,
    SignMessageDAIntermediateValue
  >;
