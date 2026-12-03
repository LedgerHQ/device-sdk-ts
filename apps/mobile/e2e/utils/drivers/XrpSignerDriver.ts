import { type HarnessServer } from "../harnessServer";
import { SignerKitDriver } from "./SignerKitDriver";

/** Drives the XRP signer in the Signers tab, like the desktop's driver. */
export class XrpSignerDriver extends SignerKitDriver {
  constructor(harness: HarnessServer) {
    super(harness, "Xrp");
  }

  getAppConfig(): Promise<void> {
    return this.run("Get App Config");
  }

  getAddress(): Promise<void> {
    return this.run("Get Address");
  }

  /** Signs `transaction`, a serialized transaction in hex. */
  signTransaction(transaction: string): Promise<void> {
    return this.run("Sign Transaction", { fields: { transaction } });
  }
}
