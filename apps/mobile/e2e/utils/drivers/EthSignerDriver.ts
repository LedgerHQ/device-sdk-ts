import { type HarnessServer } from "../harnessServer";
import { type DeviceActionResult, ResponsesDriver } from "./ResponsesDriver";
import { SignersDriver } from "./SignersDriver";

/** Drives the Ethereum signer in the Signers tab, like the desktop's driver. */
export class EthSignerDriver {
  private readonly signers: SignersDriver;
  private readonly responses: ResponsesDriver;

  constructor(harness: HarnessServer) {
    this.signers = new SignersDriver(harness);
    this.responses = new ResponsesDriver(harness);
  }

  open(): Promise<void> {
    return this.signers.openKit("Ethereum");
  }

  getAddress(): Promise<void> {
    return this.signers.run("Get address");
  }

  /** Signs `transaction`, a serialized unsigned transaction in hex. */
  signTransaction(transaction: string): Promise<void> {
    return this.signers.run("Sign transaction", {
      field: "transaction",
      text: transaction,
    });
  }

  lastResult<Output>(
    options: { timeout?: number } = {},
  ): Promise<DeviceActionResult<Output>> {
    return this.responses.lastJson<DeviceActionResult<Output>>(options);
  }

  lastError(options: { timeout?: number } = {}): Promise<string> {
    return this.responses.lastText(options);
  }
}
