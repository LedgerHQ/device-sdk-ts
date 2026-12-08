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

const GET_TRUSTED_INPUT_INS = 0x42;

export type GetTrustedInputCommandArgs = {
  readonly data: Uint8Array;
  // Set on the first chunk of a previous transaction only.
  readonly indexLookup?: number;
};

export type GetTrustedInputCommandResponse = ApduResponse;

export class GetTrustedInputCommand
  implements
    Command<
      GetTrustedInputCommandResponse,
      GetTrustedInputCommandArgs,
      BtcLegacyErrorCodes
    >
{
  readonly name = "GetTrustedInput";

  private readonly args: GetTrustedInputCommandArgs;

  private readonly errorHelper = new CommandErrorHelper<
    GetTrustedInputCommandResponse,
    BtcLegacyErrorCodes
  >(BTC_LEGACY_APP_ERRORS, BtcLegacyAppCommandErrorFactory);

  constructor(args: GetTrustedInputCommandArgs) {
    this.args = args;
  }

  getApdu(): Apdu {
    const { data, indexLookup } = this.args;
    const firstRound = indexLookup !== undefined;

    const getTrustedInputArgs: ApduBuilderArgs = {
      cla: BTC_LEGACY_CLA,
      ins: GET_TRUSTED_INPUT_INS,
      p1: firstRound ? P1.FIRST : P1.NEXT,
      p2: P2.DEFAULT,
    };

    const builder = new ApduBuilder(getTrustedInputArgs);
    if (firstRound) {
      builder.add32BitUIntToData(indexLookup);
    }
    return builder.addBufferToData(data).build();
  }

  parseResponse(
    apduResponse: ApduResponse,
  ): CommandResult<GetTrustedInputCommandResponse, BtcLegacyErrorCodes> {
    return Maybe.fromNullable(
      this.errorHelper.getError(apduResponse),
    ).orDefault(CommandResultFactory({ data: apduResponse }));
  }
}
