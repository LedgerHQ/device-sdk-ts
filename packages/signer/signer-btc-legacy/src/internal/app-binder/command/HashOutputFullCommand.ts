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

const HASH_INPUT_FINALIZE_FULL_INS = 0x4a;

export type HashOutputFullCommandArgs = {
  readonly outputChunk: Uint8Array;
  readonly isLastChunk: boolean;
};

export type HashOutputFullCommandResponse = ApduResponse;

export class HashOutputFullCommand
  implements
    Command<
      HashOutputFullCommandResponse,
      HashOutputFullCommandArgs,
      BtcLegacyErrorCodes
    >
{
  readonly name = "HashOutputFull";

  private readonly args: HashOutputFullCommandArgs;

  private readonly errorHelper = new CommandErrorHelper<
    HashOutputFullCommandResponse,
    BtcLegacyErrorCodes
  >(BTC_LEGACY_APP_ERRORS, BtcLegacyAppCommandErrorFactory);

  constructor(args: HashOutputFullCommandArgs) {
    this.args = args;
  }

  getApdu(): Apdu {
    const hashOutputFullArgs: ApduBuilderArgs = {
      cla: BTC_LEGACY_CLA,
      ins: HASH_INPUT_FINALIZE_FULL_INS,
      // 0x80 marks the last chunk, which the app answers once the outputs are
      // hashed.
      p1: this.args.isLastChunk ? P1.NEXT : P1.FIRST,
      p2: P2.DEFAULT,
    };

    return new ApduBuilder(hashOutputFullArgs)
      .addBufferToData(this.args.outputChunk)
      .build();
  }

  parseResponse(
    apduResponse: ApduResponse,
  ): CommandResult<HashOutputFullCommandResponse, BtcLegacyErrorCodes> {
    return Maybe.fromNullable(
      this.errorHelper.getError(apduResponse),
    ).orDefault(CommandResultFactory({ data: apduResponse }));
  }
}
