import { type HarnessServer } from "../harnessServer";
import { runFlow } from "../maestro";
import { type DeviceActionResult, ResponsesDriver } from "./ResponsesDriver";

/** Drives the device action list shown once a device is connected. */
export class DeviceActionsDriver {
  private readonly responses: ResponsesDriver;

  constructor(harness: HarnessServer) {
    this.responses = new ResponsesDriver(harness);
  }

  /** Back to the list: closes the open action, if any. */
  async goto(): Promise<void> {
    await runFlow("open-device-actions");
  }

  /**
   * Opens the action titled `title`, types `input.text` in the field whose
   * testID is `input.id` when given, and sends it.
   */
  async execute(
    title: string,
    input: { id: string; text: string } = { id: "", text: "" },
  ): Promise<void> {
    await runFlow("run-device-action", {
      TITLE: title,
      INPUT_ID: input.id,
      INPUT_TEXT: input.text,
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
