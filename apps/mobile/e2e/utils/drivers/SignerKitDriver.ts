import { type HarnessServer } from "../harnessServer";
import { type DeviceActionResult, ResponsesDriver } from "./ResponsesDriver";
import { type MethodInputs, SignersDriver } from "./SignersDriver";

/** What every kit driver shares: opening its kit and reading the output. */
export class SignerKitDriver {
  private readonly signers: SignersDriver;
  private readonly responses: ResponsesDriver;

  constructor(
    harness: HarnessServer,
    private readonly kit: string,
  ) {
    this.signers = new SignersDriver(harness);
    this.responses = new ResponsesDriver(harness);
  }

  open(): Promise<void> {
    return this.signers.openKit(this.kit);
  }

  protected run(title: string, inputs?: MethodInputs): Promise<void> {
    return this.signers.run(title, inputs);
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
