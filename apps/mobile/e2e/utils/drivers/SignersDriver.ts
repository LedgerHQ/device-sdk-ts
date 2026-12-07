import { type HarnessServer } from "../harnessServer";
import { runFlow } from "../maestro";

/** Drives the Signers tab: its kit list, a kit's methods and their forms. */
export class SignersDriver {
  constructor(private readonly harness: HarnessServer) {}

  /** Opens the tab on its kit list, from wherever it was left. */
  open(): Promise<void> {
    return runFlow("open-signers");
  }

  /** Opens the kit titled `kit`, e.g. "Ethereum". */
  openKit(kit: string): Promise<void> {
    return runFlow("open-signer", { KIT: kit });
  }

  /**
   * Opens the method titled `title` of the open kit, types `input.text` in its
   * field `input.field` when given, and sends it.
   */
  run(
    title: string,
    input: { field: string; text: string } = { field: "", text: "" },
  ): Promise<void> {
    return runFlow("run-signer-method", {
      TITLE: title,
      FIELD: input.field,
      TEXT: input.text,
    });
  }

  /** Which kits built when the tab opened, e.g. "Built: Ethereum, Bitcoin". */
  kitsStatus(): Promise<string> {
    return this.harness.read("read-text", { ID: "text_signer-kits-status" });
  }
}
