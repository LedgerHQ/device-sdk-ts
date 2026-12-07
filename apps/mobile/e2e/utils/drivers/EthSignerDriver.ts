import { type HarnessServer } from "../harnessServer";
import { DeviceActionsDriver } from "./DeviceActionsDriver";
import { type DeviceActionResult } from "./ResponsesDriver";

/** Drives the Ethereum signer actions, which sit in the device action list. */
export class EthSignerDriver {
  private readonly deviceActions: DeviceActionsDriver;

  constructor(harness: HarnessServer) {
    this.deviceActions = new DeviceActionsDriver(harness);
  }

  open(): Promise<void> {
    return this.deviceActions.goto();
  }

  getAddress(): Promise<void> {
    return this.deviceActions.execute("Ethereum: Get address");
  }

  /** Signs `transaction`, a serialized unsigned transaction in hex. */
  signTransaction(transaction: string): Promise<void> {
    return this.deviceActions.execute("Ethereum: Sign transaction", {
      id: "eth-transaction-input",
      text: transaction,
    });
  }

  lastResult<Output>(
    options: { timeout?: number } = {},
  ): Promise<DeviceActionResult<Output>> {
    return this.deviceActions.lastResult<Output>(options);
  }

  lastError(options: { timeout?: number } = {}): Promise<string> {
    return this.deviceActions.lastError(options);
  }
}
