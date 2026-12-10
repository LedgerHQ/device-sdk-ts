import {
  type Apdu,
  ApduBuilder,
  type ApduBuilderArgs,
  type ApduResponse,
  type Command,
  type CommandResult,
  CommandResultFactory,
  InvalidStatusWordError,
} from "@ledgerhq/device-management-kit";
import {
  CommandErrorHelper,
  DerivationPathUtils,
} from "@ledgerhq/signer-utils";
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

const HASH_SIGN_INS = 0x48;
// Length of the user validation code, which no app on this protocol asks for.
const USER_VALIDATION_CODE_LENGTH = 0x00;
const DER_SEQUENCE_TAG = 0x30;

export type SignTransactionCommandArgs = {
  readonly derivationPath: string;
  readonly lockTime: number;
  readonly sigHashType: number;
  // Transactions in the sapling format.
  readonly expiryHeight?: Uint8Array;
};

export type SignTransactionCommandResponse = {
  // DER signature followed by the sighash type.
  readonly signature: Uint8Array;
};

export class SignTransactionCommand
  implements
    Command<
      SignTransactionCommandResponse,
      SignTransactionCommandArgs,
      BtcLegacyErrorCodes
    >
{
  readonly name = "SignTransaction";

  private readonly args: SignTransactionCommandArgs;

  private readonly errorHelper = new CommandErrorHelper<
    SignTransactionCommandResponse,
    BtcLegacyErrorCodes
  >(BTC_LEGACY_APP_ERRORS, BtcLegacyAppCommandErrorFactory);

  constructor(args: SignTransactionCommandArgs) {
    this.args = args;
  }

  getApdu(): Apdu {
    const signTransactionArgs: ApduBuilderArgs = {
      cla: BTC_LEGACY_CLA,
      ins: HASH_SIGN_INS,
      p1: P1.FIRST,
      p2: P2.DEFAULT,
    };

    const builder = new ApduBuilder(signTransactionArgs);

    const path = DerivationPathUtils.splitPath(this.args.derivationPath);
    builder.add8BitUIntToData(path.length);
    path.forEach((element) => {
      builder.add32BitUIntToData(element);
    });

    builder
      .add8BitUIntToData(USER_VALIDATION_CODE_LENGTH)
      .add32BitUIntToData(this.args.lockTime)
      .add8BitUIntToData(this.args.sigHashType);
    if (this.args.expiryHeight !== undefined) {
      builder.addBufferToData(this.args.expiryHeight);
    }
    return builder.build();
  }

  parseResponse(
    apduResponse: ApduResponse,
  ): CommandResult<SignTransactionCommandResponse, BtcLegacyErrorCodes> {
    return Maybe.fromNullable(
      this.errorHelper.getError(apduResponse),
    ).orDefaultLazy(() => {
      if (apduResponse.data.length === 0) {
        return CommandResultFactory({
          error: new InvalidStatusWordError("Signature is missing"),
        });
      }

      // The app sets the parity of R in the first byte, where a DER signature
      // has its sequence tag.
      const signature = Uint8Array.from(apduResponse.data);
      signature[0] = DER_SEQUENCE_TAG;

      return CommandResultFactory({ data: { signature } });
    });
  }
}
