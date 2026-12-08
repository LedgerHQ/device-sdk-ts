import { type LegacyCoinProfile } from "@api/model/LegacyCoinProfile";
import { SIGHASH_ALL } from "@internal/app-binder/task/utils/legacyTransactionUtils";

export const LITECOIN_PROFILE: LegacyCoinProfile = {
  appName: "Litecoin",
  xpubVersion: 0x019da462,
  segwit: true,
  sigHashType: SIGHASH_ALL,
  transactionFormat: "legacy",
};
