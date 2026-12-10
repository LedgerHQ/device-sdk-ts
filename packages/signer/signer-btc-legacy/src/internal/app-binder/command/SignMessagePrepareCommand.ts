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

import { type BtcLegacyErrorCodes } from "@api/model/BtcLegacyErrorCodes";
import {
  BTC_LEGACY_CLA,
  P1,
  P2,
} from "@internal/app-binder/command/utils/apduHeaderUtils";
import {
  BTC_LEGACY_APP_ERRORS,
  BtcLegacyAppCommandErrorFactory,
} from "@internal/app-binder/command/utils/btcLegacyApplicationErrors";

const SIGN_MESSAGE_INS = 0x4e;

export type SignMessagePrepareCommandArgs = {
  readonly chunk: Uint8Array;
  readonly isFirstChunk: boolean;
};

export type SignMessagePrepareCommandResponse = ApduResponse;

export class SignMessagePrepareCommand
  implements
    Command<
      SignMessagePrepareCommandResponse,
      SignMessagePrepareCommandArgs,
      BtcLegacyErrorCodes
    >
{
  readonly name = "SignMessagePrepare";

  private readonly args: SignMessagePrepareCommandArgs;

  private readonly errorHelper = new CommandErrorHelper<
    SignMessagePrepareCommandResponse,
    BtcLegacyErrorCodes
  >(BTC_LEGACY_APP_ERRORS, BtcLegacyAppCommandErrorFactory);

  constructor(args: SignMessagePrepareCommandArgs) {
    this.args = args;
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
  ): CommandResult<SignMessagePrepareCommandResponse, BtcLegacyErrorCodes> {
    return Maybe.fromNullable(
      this.errorHelper.getError(apduResponse),
    ).orDefault(CommandResultFactory({ data: apduResponse }));
  }
}
