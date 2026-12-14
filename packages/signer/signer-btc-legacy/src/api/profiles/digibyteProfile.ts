import { type LegacyCoinProfile } from "@api/model/LegacyCoinProfile";
import { SIGHASH_ALL } from "@internal/app-binder/task/utils/legacyTransactionUtils";

export const DIGIBYTE_PROFILE: LegacyCoinProfile = {
  appName: "Digibyte",
  xpubVersion: 0x0488b21e,
  segwit: true,
  sigHashType: SIGHASH_ALL,
  transactionFormat: "legacy",
};
