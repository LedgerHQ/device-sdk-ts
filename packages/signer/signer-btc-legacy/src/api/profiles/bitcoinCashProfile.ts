import { type LegacyCoinProfile } from "@api/model/LegacyCoinProfile";
// eslint-disable-next-line layers/api-internal-type-only -- Profiles read BTC_LEGACY_ERRORS from internal/: the values are not in api/ yet
import {
  BTC_LEGACY_ERRORS,
  type BtcLegacyErrorCodes,
} from "@internal/app-binder/command/utils/btcLegacyApplicationErrors";
// eslint-disable-next-line layers/api-internal-type-only -- Profiles read the SIGHASH value from internal/: it is not in api/ yet
import { SIGHASH_ALL_FORKID } from "@internal/app-binder/task/utils/legacyTransactionUtils";

export const BITCOIN_CASH_PROFILE: LegacyCoinProfile<BtcLegacyErrorCodes> = {
  appName: "Bitcoin Cash",
  errors: BTC_LEGACY_ERRORS,
  xpubVersion: 0x0488b21e,
  segwit: false,
  sigHashType: SIGHASH_ALL_FORKID,
  transactionFormat: "bip143",
};
