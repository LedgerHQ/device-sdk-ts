import { type HarnessServer } from "../harnessServer";
import { exactly, runFlow, runSteps } from "../maestro";

export type MethodInputs = {
  /** Text to type, by field name: the field's testID is `input-text_<name>`. */
  fields?: Record<string, string>;
  /** Switches to flip, by field name: `input-switch_<name>`. */
  switches?: string[];
};

const scrollAndTap = (id: string) => [
  { scrollUntilVisible: { element: { id: exactly(id) } } },
  { tapOn: { id: exactly(id) } },
];

/** Drives the Signers tab: its kit list, a kit's methods and their forms. */
export class SignersDriver {
  constructor(private readonly harness: HarnessServer) {}

  /** Opens the tab on its kit list, from wherever it was left. */
  open(): Promise<void> {
    return runFlow("open-signers");
  }

  /** Opens the kit titled `kit`, e.g. "Ethereum". */
  openKit(kit: string): Promise<void> {
    return runFlow("open-signer", { KIT: exactly(kit) });
  }

  /**
   * Opens the method titled `title` of the open kit, fills its form with
   * `inputs` and sends it.
   */
  run(
    title: string,
    { fields = {}, switches = [] }: MethodInputs = {},
  ): Promise<void> {
    return runSteps(title, [
      ...scrollAndTap(`CTA_command-${title}`),
      ...Object.entries(fields).flatMap(([field, text]) => {
        const id = exactly(`input-text_${field}`);
        return [
          ...scrollAndTap(`input-text_${field}`),
          // A tap sometimes leaves the field unfocused: the text would go
          // nowhere. No hideKeyboard either: without a keyboard up, it presses
          // Back, which leaves the form.
          {
            runFlow: {
              when: { notVisible: { id, focused: true } },
              commands: [{ tapOn: { id } }],
            },
          },
          { eraseText: 300 },
          { inputText: text },
          // Typing long hex or base64 can drop a character, and a longer
          // default can outlive the erase: either would send different data.
          { assertVisible: { id, text: exactly(text) } },
        ];
      }),
      ...switches.flatMap(field => scrollAndTap(`input-switch_${field}`)),
      ...scrollAndTap("CTA_send-device-action"),
    ]);
  }

  /** Which kits built when the tab opened, e.g. "Built: Ethereum, Bitcoin". */
  kitsStatus(): Promise<string> {
    return this.harness.read("read-text", { ID: "text_signer-kits-status" });
  }
}
