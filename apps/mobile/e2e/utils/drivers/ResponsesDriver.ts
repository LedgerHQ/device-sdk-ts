import { type HarnessServer } from "../harnessServer";

export interface DeviceActionResult<Output> {
  status: string;
  output?: Output;
  error?: unknown;
}

/** Reads the output of the open action, like the desktop's responses box. */
export class ResponsesDriver {
  constructor(private readonly harness: HarnessServer) {}

  /**
   * Waits until the output is final and returns its text. A completed action is
   * rendered as JSON, an error with `util.inspect`. The default timeout covers
   * a Speculos cold start, which takes up to 120s.
   */
  lastText({ timeout = 150_000 }: { timeout?: number } = {}): Promise<string> {
    return this.harness.read("read-result", { TIMEOUT: String(timeout) });
  }

  /** The final output parsed, failing with its text when the action errored. */
  async lastJson<T>(options: { timeout?: number } = {}): Promise<T> {
    const text = await this.lastText(options);
    try {
      return JSON.parse(text) as T;
    } catch {
      throw new Error(`The action failed:\n${text}`);
    }
  }
}
