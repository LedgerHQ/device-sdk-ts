import { type LegacyCoinProfile } from "@api/model/LegacyCoinProfile";
import { SIGHASH_ALL } from "@internal/app-binder/task/utils/legacyTransactionUtils";

export const DOGECOIN_PROFILE: LegacyCoinProfile = {
  appName: "Dogecoin",
  xpubVersion: 0x02facafd,
  segwit: false,
  sigHashType: SIGHASH_ALL,
  transactionFormat: "legacy",
};
