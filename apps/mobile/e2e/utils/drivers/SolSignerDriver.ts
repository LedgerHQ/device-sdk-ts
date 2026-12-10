import { type HarnessServer } from "../harnessServer";
import { SignerKitDriver } from "./SignerKitDriver";

/** Drives the Solana signer in the Signers tab, like the desktop's driver. */
export class SolSignerDriver extends SignerKitDriver {
  constructor(harness: HarnessServer) {
    super(harness, "Solana");
  }

  getAddress(): Promise<void> {
    return this.run("Get address");
  }

  /** Signs `transaction`, a serialized transaction in base64. */
  signTransaction(transaction: string): Promise<void> {
    return this.run("Sign transaction", { fields: { transaction } });
  }

  /** Signs the default off-chain message, "Hello World". */
  signOffChainMessage(): Promise<void> {
    return this.run("Sign off chain message");
  }
}
