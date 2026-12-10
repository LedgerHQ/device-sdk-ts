import { DeviceExchangeError } from "@ledgerhq/device-management-kit";

import { type ZcashErrorCodes } from "./zcashApplicationErrors";

/**
 * A UTXO whose source transaction is a v7 (ZIP 248) cannot be turned into a
 * trusted input: no Zcash app parses that format on the legacy transparent path.
 *
 * Reported before any APDU, in place of the 6a80 the app answers to the version
 * word of a v7 — a status word a dozen unrelated causes share. Nothing is signed,
 * so the caller can leave the UTXO out and spend the others.
 */
export class UnsupportedV7TransactionError extends DeviceExchangeError<ZcashErrorCodes> {
  constructor() {
    super({
      tag: "UnsupportedV7TransactionError",
      message:
        "The Zcash app does not support V7 (ZIP 248) source transactions on the transparent signing path, so a UTXO received from one cannot be signed.",
      errorCode: "unsupported_v7_transaction",
    });
  }
}
