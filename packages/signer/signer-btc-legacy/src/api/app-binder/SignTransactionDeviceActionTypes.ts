import {
  type CommandErrorResult,
  type ExecuteDeviceActionReturnType,
  type HexaString,
  type OpenAppDAError,
  type OpenAppDARequiredInteraction,
  type UserInteractionRequired,
} from "@ledgerhq/device-management-kit";

import { type BtcLegacyErrorCodes } from "@internal/app-binder/command/utils/btcLegacyApplicationErrors";

export type SignTransactionDAOutput = HexaString;

export type SignTransactionDAError =
  | OpenAppDAError
  | CommandErrorResult<BtcLegacyErrorCodes>["error"];

export type SignTransactionDAIntermediateValue = {
  readonly requiredUserInteraction:
    | OpenAppDARequiredInteraction
    | UserInteractionRequired.SignTransaction;
};

export type SignTransactionDAReturnType = ExecuteDeviceActionReturnType<
  SignTransactionDAOutput,
  SignTransactionDAError,
  SignTransactionDAIntermediateValue
>;
