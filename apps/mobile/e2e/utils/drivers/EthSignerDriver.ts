import { type HarnessServer } from "../harnessServer";
import { SignerKitDriver } from "./SignerKitDriver";

/** Drives the Ethereum signer in the Signers tab, like the desktop's driver. */
export class EthSignerDriver extends SignerKitDriver {
  constructor(harness: HarnessServer) {
    super(harness, "Ethereum");
  }

  getAddress({
    checkOnDevice = false,
  }: { checkOnDevice?: boolean } = {}): Promise<void> {
    return this.run("Get address", {
      switches: checkOnDevice ? ["checkOnDevice"] : [],
    });
  }

  /** Signs the default message, "Hello World". */
  signMessage(): Promise<void> {
    return this.run("Sign message");
  }

  /** Signs `transaction`, a serialized unsigned transaction in hex. */
  signTransaction(transaction: string): Promise<void> {
    return this.run("Sign transaction", { fields: { transaction } });
  }

  /** Signs `message`, an EIP-712 message as JSON; by default, the desktop's. */
  signTypedMessage(message?: string): Promise<void> {
    return this.run("Sign typed message", {
      fields: message === undefined ? {} : { message },
    });
  }
}
