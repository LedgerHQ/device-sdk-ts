import {
  type Apdu,
  ApduBuilder,
  type ApduBuilderArgs,
  type ApduResponse,
  type Command,
  type CommandResult,
  CommandResultFactory,
} from "@ledgerhq/device-management-kit";
import { CommandErrorHelper } from "@ledgerhq/signer-utils";
import { Maybe } from "purify-ts";

import { type LegacyErrorConfig } from "@api/model/LegacyCoinProfile";
import {
  BTC_LEGACY_CLA,
  P1,
  P2,
} from "@internal/app-binder/command/utils/apduHeaderUtils";

const SIGN_MESSAGE_INS = 0x4e;

export type SignMessagePrepareCommandArgs = {
  readonly chunk: Uint8Array;
  readonly isFirstChunk: boolean;
};

export type SignMessagePrepareCommandResponse = ApduResponse;

export class LegacySignMessagePrepareCommand<ErrorCodes extends string>
  implements
    Command<
      SignMessagePrepareCommandResponse,
      SignMessagePrepareCommandArgs,
      ErrorCodes
    >
{
  readonly name = "SignMessagePrepare";

  private readonly args: SignMessagePrepareCommandArgs;

  private readonly errorHelper: CommandErrorHelper<
    SignMessagePrepareCommandResponse,
    ErrorCodes
  >;

  constructor(
    args: SignMessagePrepareCommandArgs,
    errors: LegacyErrorConfig<ErrorCodes>,
  ) {
    this.args = args;
    this.errorHelper = new CommandErrorHelper(errors.errors, errors.factory);
  }

  getApdu(): Apdu {
    const signMessagePrepareArgs: ApduBuilderArgs = {
      cla: BTC_LEGACY_CLA,
      ins: SIGN_MESSAGE_INS,
      p1: P1.FIRST,
      p2: this.args.isFirstChunk
        ? P2.SIGN_MESSAGE_FIRST_CHUNK
        : P2.SIGN_MESSAGE_NEXT_CHUNK,
    };

    return new ApduBuilder(signMessagePrepareArgs)
      .addBufferToData(this.args.chunk)
      .build();
  }

  parseResponse(
    apduResponse: ApduResponse,
  ): CommandResult<SignMessagePrepareCommandResponse, ErrorCodes> {
    return Maybe.fromNullable(
      this.errorHelper.getError(apduResponse),
    ).orDefault(CommandResultFactory({ data: apduResponse }));
  }
}
