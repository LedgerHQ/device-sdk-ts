import { type LegacyCoinProfile } from "@api/model/LegacyCoinProfile";
import { SIGHASH_ALL_FORKID } from "@internal/app-binder/task/utils/legacyTransactionUtils";

export const BITCOIN_GOLD_PROFILE: LegacyCoinProfile = {
  appName: "Bitcoin Gold",
  xpubVersion: 0x0488b21e,
  segwit: true,
  sigHashType: SIGHASH_ALL_FORKID,
  transactionFormat: "bip143",
};
