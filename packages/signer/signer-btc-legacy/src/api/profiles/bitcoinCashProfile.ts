import { type LegacyCoinProfile } from "@api/model/LegacyCoinProfile";
import { SIGHASH_ALL_FORKID } from "@internal/app-binder/task/utils/legacyTransactionUtils";

export const BITCOIN_CASH_PROFILE: LegacyCoinProfile = {
  appName: "Bitcoin Cash",
  xpubVersion: 0x0488b21e,
  segwit: false,
  sigHashType: SIGHASH_ALL_FORKID,
  transactionFormat: "bip143",
};
