import { type HarnessServer, RESULT_URL } from "../harnessServer";
import { runFlow } from "../maestro";

export interface DeviceActionResult<Output> {
  status: string;
  output?: Output;
  error?: unknown;
}

/** Reads the output of the open device action, like the desktop's box. */
export class ResponsesDriver {
  constructor(private readonly harness: HarnessServer) {}

  /**
   * Waits until the output is final (completed or error) and returns its text.
   * An error is rendered with `util.inspect`, not as JSON.
   */
  async lastText({
    timeout = 90_000,
  }: { timeout?: number } = {}): Promise<string> {
    this.harness.takeResult();
    await runFlow("read-result", {
      RESULT_URL,
      TIMEOUT: String(timeout),
    });
    const text = this.harness.takeResult();
    if (text === undefined) {
      throw new Error("The read-result flow posted no output");
    }
    return text;
  }

  /** The final output parsed, failing with its text when the action errored. */
  async lastJson<T>(options: { timeout?: number } = {}): Promise<T> {
    const text = await this.lastText(options);
    try {
      return JSON.parse(text) as T;
    } catch {
      throw new Error(`The device action failed:\n${text}`);
    }
  }
}
