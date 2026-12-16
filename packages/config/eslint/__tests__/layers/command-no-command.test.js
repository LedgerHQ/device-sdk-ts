import { describe, expect, it } from "vitest";

import { importOf, lintKit, ruleIds } from "../lint.js";

const RULE = "layers/command-no-command";
const COMMAND = "src/internal/app-binder/command/FooCommand.ts";

describe(RULE, () => {
  it.each([
    ["a sibling command", "./OtherCommand"],
    ["a command in a sub-folder", "./sub/OtherCommand"],
    ["an aliased command", "@internal/app-binder/command/OtherCommand"],
  ])("reports %s", async (_, source) => {
    const messages = await lintKit(importOf(source), COMMAND);

    expect(ruleIds(messages)).toContain(RULE);
  });

  it.each([
    ["command utils", "./utils/apdu"],
    [
      "a sibling module that is not a command",
      "./handlers/GetPreimageCommandHandler",
    ],
    [
      "a helper module that is not a command",
      "@internal/app-binder/command/handlers/GetPreimageCommandHandler",
    ],
  ])("accepts %s", async (_, source) => {
    const messages = await lintKit(importOf(source), COMMAND);

    expect(ruleIds(messages)).not.toContain(RULE);
  });

  it("lets command utils import a command", async () => {
    const messages = await lintKit(
      importOf("@internal/app-binder/command/FooCommand"),
      "src/internal/app-binder/command/utils/apdu.ts",
    );

    expect(ruleIds(messages)).not.toContain(RULE);
  });

  it("ignores test files", async () => {
    const messages = await lintKit(
      importOf("./OtherCommand"),
      "src/internal/app-binder/command/FooCommand.test.ts",
    );

    expect(ruleIds(messages)).not.toContain(RULE);
  });
});
