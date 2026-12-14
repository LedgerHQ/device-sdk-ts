import { type LegacyCoinProfile } from "@api/model/LegacyCoinProfile";
import { SIGHASH_ALL } from "@internal/app-binder/task/utils/legacyTransactionUtils";

export const DASH_PROFILE: LegacyCoinProfile = {
  appName: "Dash",
  xpubVersion: 0x02fe52f8,
  segwit: false,
  sigHashType: SIGHASH_ALL,
  transactionFormat: "legacy",
};
