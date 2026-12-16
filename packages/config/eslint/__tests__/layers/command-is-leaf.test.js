import { describe, expect, it } from "vitest";

import { importOf, lintKit, ruleIds, typeImportOf } from "../lint.js";

const RULE = "layers/command-is-leaf";
const COMMAND = "src/internal/app-binder/command/FooCommand.ts";

describe(RULE, () => {
  it.each([
    ["the public api root", "@api"],
    ["a task", "@internal/app-binder/task/FooTask"],
    ["a service", "@internal/app-binder/services/FooService"],
    [
      "a device action",
      "@internal/app-binder/device-action/Foo/FooDeviceAction",
    ],
  ])("reports %s", async (_, source) => {
    const messages = await lintKit(importOf(source), COMMAND);

    expect(ruleIds(messages)).toContain(RULE);
  });

  it("reports a type import too", async () => {
    const messages = await lintKit(
      typeImportOf("@internal/app-binder/task/FooTask"),
      COMMAND,
    );

    expect(ruleIds(messages)).toContain(RULE);
  });

  it.each([
    ["command utils", "@internal/app-binder/command/utils/apdu"],
    ["an api model", "@api/model/Foo"],
    ["a package", "@ledgerhq/device-management-kit"],
  ])("accepts %s", async (_, source) => {
    const messages = await lintKit(importOf(source), COMMAND);

    expect(ruleIds(messages)).not.toContain(RULE);
  });

  it("is silenced by a described disable directive", async () => {
    const messages = await lintKit(
      `// eslint-disable-next-line ${RULE} -- reason\n${importOf("@internal/app-binder/task/FooTask")}`,
      COMMAND,
    );

    expect(ruleIds(messages)).not.toContain(RULE);
  });
});
