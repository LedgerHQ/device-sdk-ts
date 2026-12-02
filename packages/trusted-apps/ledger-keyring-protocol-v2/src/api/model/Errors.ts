import { GeneralDmkError } from "@ledgerhq/device-management-kit";

export class LKRPV2NotImplementedError extends GeneralDmkError {
  override readonly _tag = "LedgerKeyringProtocolV2Error";
  constructor(readonly message = "Not implemented.") {
    super(message);
  }
}

export class LKRPV2UnsupportedModeError extends GeneralDmkError {
  override readonly _tag = "LedgerKeyringProtocolV2Error";
  constructor(readonly message = "Not supported in this mode.") {
    super(message);
  }
}

export type LKRPV2Error =
  | LKRPV2NotImplementedError
  | LKRPV2UnsupportedModeError;
