import { type LegacyCoinProfile } from "@api/model/LegacyCoinProfile";
import { SIGHASH_ALL } from "@internal/app-binder/task/utils/legacyTransactionUtils";

export const KOMODO_PROFILE: LegacyCoinProfile = {
  appName: "Komodo",
  xpubVersion: 0xf9eee48d,
  segwit: false,
  sigHashType: SIGHASH_ALL,
  transactionFormat: "sapling",
};
