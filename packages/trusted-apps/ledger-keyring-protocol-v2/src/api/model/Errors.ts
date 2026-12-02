import { GeneralDmkError } from "@ledgerhq/device-management-kit";

export class LKRPV2NotImplementedError extends GeneralDmkError {
  override readonly _tag = "LedgerKeyringProtocolV2Error";
  constructor(readonly message = "Not implemented.") {
    super(message);
  }
}

export type LKRPV2Error = LKRPV2NotImplementedError;
