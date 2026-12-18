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

// The kit has no rootId yet. A DEVICE kit gets it from `createTree`. A
// KEYPAIR kit gets it from the build input or from `requestMembership`.
export class LKRPV2TreeNotFoundError extends GeneralDmkError {
  override readonly _tag = "LedgerKeyringProtocolV2Error";
  constructor(readonly message = "The kit has no tree yet.") {
    super(message);
  }
}

export type LKRPV2Error =
  | LKRPV2NotImplementedError
  | LKRPV2UnsupportedModeError
  | LKRPV2TreeNotFoundError;
