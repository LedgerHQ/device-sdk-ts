import { type LegacyCoinProfile } from "@api/model/LegacyCoinProfile";
// eslint-disable-next-line layers/api-internal-type-only -- Profiles read BTC_LEGACY_ERRORS from internal/: the values are not in api/ yet
import {
  BTC_LEGACY_ERRORS,
  type BtcLegacyErrorCodes,
} from "@internal/app-binder/command/utils/btcLegacyApplicationErrors";
// eslint-disable-next-line layers/api-internal-type-only -- Profiles read the SIGHASH value from internal/: it is not in api/ yet
import { SIGHASH_ALL } from "@internal/app-binder/task/utils/legacyTransactionUtils";

export const DOGECOIN_PROFILE: LegacyCoinProfile<BtcLegacyErrorCodes> = {
  appName: "Dogecoin",
  errors: BTC_LEGACY_ERRORS,
  xpubVersion: 0x02facafd,
  segwit: false,
  sigHashType: SIGHASH_ALL,
  transactionFormat: "legacy",
};
