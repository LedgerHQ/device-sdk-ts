import {
  type Apdu,
  ApduBuilder,
  type ApduBuilderArgs,
  type ApduResponse,
  bufferToHexaString,
  type Command,
  type CommandResult,
  CommandResultFactory,
  InvalidStatusWordError,
} from "@ledgerhq/device-management-kit";
import { CommandErrorHelper } from "@ledgerhq/signer-utils";
import { Maybe } from "purify-ts";

import { type BtcLegacyErrorCodes } from "@api/model/BtcLegacyErrorCodes";
import { type Signature } from "@api/model/Signature";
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
// Length of the user validation code, which no app on this protocol asks for.
const USER_VALIDATION_CODE_LENGTH = 0x00;
const DER_SEQUENCE_TAG = 0x30;
const DER_R_LENGTH_OFFSET = 3;
const SIGNATURE_INTEGER_LENGTH = 32;

export type SignMessageSignCommandResponse = Signature;

export class SignMessageSignCommand
  implements Command<SignMessageSignCommandResponse, void, BtcLegacyErrorCodes>
{
  readonly name = "SignMessageSign";

  private readonly errorHelper = new CommandErrorHelper<
    SignMessageSignCommandResponse,
    BtcLegacyErrorCodes
  >(BTC_LEGACY_APP_ERRORS, BtcLegacyAppCommandErrorFactory);

  getApdu(): Apdu {
    const signMessageSignArgs: ApduBuilderArgs = {
      cla: BTC_LEGACY_CLA,
      ins: SIGN_MESSAGE_INS,
      p1: P1.NEXT,
      p2: P2.DEFAULT,
    };

    return new ApduBuilder(signMessageSignArgs)
      .add8BitUIntToData(USER_VALIDATION_CODE_LENGTH)
      .build();
  }

  parseResponse(
    apduResponse: ApduResponse,
  ): CommandResult<SignMessageSignCommandResponse, BtcLegacyErrorCodes> {
    return Maybe.fromNullable(
      this.errorHelper.getError(apduResponse),
    ).orDefaultLazy(() => {
      // A DER signature whose sequence tag holds the parity of R instead.
      const { data } = apduResponse;
      const rLength = data[DER_R_LENGTH_OFFSET] ?? 0;
      const rStart = DER_R_LENGTH_OFFSET + 1;
      const sStart = rStart + rLength + 2;
      const sLength = data[sStart - 1] ?? 0;
      if (rLength === 0 || sLength === 0 || data.length < sStart + sLength) {
        return CommandResultFactory({
          error: new InvalidStatusWordError("Invalid signature"),
        });
      }

      return CommandResultFactory({
        data: {
          v: data[0]! - DER_SEQUENCE_TAG,
          r: bufferToHexaString(
            toIntegerBytes(data.subarray(rStart, rStart + rLength)),
          ),
          s: bufferToHexaString(
            toIntegerBytes(data.subarray(sStart, sStart + sLength)),
          ),
        },
      });
    });
  }
}

// DER writes an integer on as few bytes as it can, with a zero in front when
// its high bit is set, whereas compact signatures need it on 32 bytes.
const toIntegerBytes = (integer: Uint8Array): Uint8Array => {
  const bytes = new Uint8Array(SIGNATURE_INTEGER_LENGTH);
  const significant = integer.subarray(
    Math.max(0, integer.length - SIGNATURE_INTEGER_LENGTH),
  );
  bytes.set(significant, SIGNATURE_INTEGER_LENGTH - significant.length);
  return bytes;
};
