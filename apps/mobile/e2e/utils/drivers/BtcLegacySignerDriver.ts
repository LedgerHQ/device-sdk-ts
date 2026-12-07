import { type HarnessServer } from "../harnessServer";
import { SignerKitDriver } from "./SignerKitDriver";

/**
 * Drives the Litecoin or Dogecoin signer in the Signers tab, like the desktop's
 * driver. Without inputs, a method uses the tab's defaults: the desktop's.
 */
export class BtcLegacySignerDriver extends SignerKitDriver {
  constructor(harness: HarnessServer, kit: "Litecoin" | "Dogecoin") {
    super(harness, kit);
  }

  getAddress(): Promise<void> {
    return this.run("Get Address");
  }

  getExtendedPublicKey(): Promise<void> {
    return this.run("Get extended public key");
  }

  /** Signs the default transaction: one input and one output. */
  signTransaction(): Promise<void> {
    return this.run("Sign Transaction");
  }
}
