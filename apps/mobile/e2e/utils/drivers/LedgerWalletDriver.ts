import { type HarnessServer } from "../harnessServer";
import { SignerKitDriver } from "./SignerKitDriver";

/** Drives the Ledger Wallet kit in the Signers tab. */
export class LedgerWalletDriver extends SignerKitDriver {
  constructor(harness: HarnessServer) {
    super(harness, "Ledger Wallet");
  }

  getCustomLockScreenInfo(): Promise<void> {
    return this.run("Get Custom Lock Screen Info");
  }
}
