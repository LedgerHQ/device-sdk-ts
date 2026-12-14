import { type LegacyCoinProfile } from "@api/model/LegacyCoinProfile";
import { SIGHASH_ALL } from "@internal/app-binder/task/utils/legacyTransactionUtils";

export const HORIZEN_PROFILE: LegacyCoinProfile = {
  appName: "Horizen",
  xpubVersion: 0x0488b21e,
  segwit: false,
  sigHashType: SIGHASH_ALL,
  transactionFormat: "legacy",
};
