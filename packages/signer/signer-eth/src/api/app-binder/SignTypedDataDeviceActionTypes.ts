import { type ContextModule } from "@ledgerhq/context-module";
import {
  type CommandErrorResult,
  type DeviceActionState,
  type ExecuteDeviceActionReturnType,
  type OpenAppDAError,
  type OpenAppDARequiredInteraction,
  type UserInteractionRequired,
} from "@ledgerhq/device-management-kit";

import { type GetConfigCommandResponse } from "@api/app-binder/GetConfigCommandTypes";
import { type Signature } from "@api/model/Signature";
import { type TypedData } from "@api/model/TypedData";
import { type EthErrorCodes } from "@internal/app-binder/command/utils/ethAppErrors";
import type { BuildEIP712ContextTaskResult } from "@internal/app-binder/task/BuildEIP712ContextTask";
import type { ContextWithSubContexts } from "@internal/app-binder/task/BuildFullContextsTask";
import { type TransactionMapperService } from "@internal/transaction/service/mapper/TransactionMapperService";
import { type TransactionParserService } from "@internal/transaction/service/parser/TransactionParserService";
import { type TypedDataParserService } from "@internal/typed-data/service/TypedDataParserService";

export enum SignTypedDataDAStateStep {
  OPEN_APP = "signer.eth.steps.openApp",
  GET_APP_CONFIG = "signer.eth.steps.getAppConfig",
  GET_ADDRESS = "signer.eth.steps.getAddress",
  WEB3_CHECKS_OPT_IN = "signer.eth.steps.web3ChecksOptIn",
  WEB3_CHECKS_OPT_IN_RESULT = "signer.eth.steps.web3ChecksOptInResult",
  BUILD_CONTEXT = "signer.eth.steps.buildContext",
  PROVIDE_CONTEXT = "signer.eth.steps.provideContext",
  PROVIDE_GENERIC_CONTEXT = "signer.eth.steps.provideGenericContext",
  SIGN_TYPED_DATA = "signer.eth.steps.signTypedData",
  SIGN_TYPED_DATA_LEGACY = "signer.eth.steps.signTypedDataLegacy",
  SIGN_TYPED_DATA_V2 = "signer.eth.steps.signTypedDataV2",
  DETECT_BLIND_SIGNING = "signer.eth.steps.detectBlindSigning",
}

export type SignTypedDataDAOutput = Signature;

export type SignTypedDataDAInput = {
  readonly derivationPath: string;
  readonly data: TypedData;
  readonly parser: TypedDataParserService;
  readonly transactionMapper: TransactionMapperService;
  readonly transactionParser: TransactionParserService;
  readonly contextModule: ContextModule;
  readonly skipOpenApp: boolean;
};

export type SignTypedDataDAError =
  | OpenAppDAError
  | CommandErrorResult<EthErrorCodes>["error"];

type SignTypedDataDARequiredInteraction =
  | OpenAppDARequiredInteraction
  | UserInteractionRequired.Web3ChecksOptIn
  | UserInteractionRequired.SignTypedData;

export type SignTypedDataDAIntermediateValue =
  | {
      requiredUserInteraction: SignTypedDataDARequiredInteraction;
      step: Exclude<
        SignTypedDataDAStateStep,
        SignTypedDataDAStateStep.WEB3_CHECKS_OPT_IN_RESULT
      >;
    }
  | {
      requiredUserInteraction: UserInteractionRequired.None;
      step: SignTypedDataDAStateStep.WEB3_CHECKS_OPT_IN_RESULT;
      result: boolean;
    };

export type SignTypedDataDAState = DeviceActionState<
  SignTypedDataDAOutput,
  SignTypedDataDAError,
  SignTypedDataDAIntermediateValue
>;

export type SignTypedDataDAInternalState = {
  readonly error: SignTypedDataDAError | null;
  readonly appConfig: GetConfigCommandResponse | null;
  readonly from: string | null;
  readonly typedDataContext: BuildEIP712ContextTaskResult | null;
  /** The description of an EIP-712 V2 message, empty when it is signed raw */
  readonly typedDataV2Contexts: ContextWithSubContexts[] | null;
  /** The metadata of that description that could not be loaded */
  readonly typedDataV2ContextErrorCount: number;
  readonly signature: Signature | null;
  readonly isBlindSign: boolean | null;
  readonly usedFallback: boolean;
};

export type SignTypedDataDAReturnType = ExecuteDeviceActionReturnType<
  SignTypedDataDAOutput,
  SignTypedDataDAError,
  SignTypedDataDAIntermediateValue
>;
