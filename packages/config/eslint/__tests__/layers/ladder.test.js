import { describe, expect, it } from "vitest";

import { importOf, lintKit, ruleIds } from "../lint.js";

const RULE = "layers/ladder";

const USE_CASE = "src/internal/use-cases/FooUseCase.ts";
const APP_BINDER = "src/internal/app-binder/FooAppBinder.ts";
const DEVICE_ACTION =
  "src/internal/app-binder/device-action/Foo/FooDeviceAction.ts";
const TASK = "src/internal/app-binder/task/FooTask.ts";
const ETH_USE_CASE = "src/internal/address/use-case/GetAddressUseCase.ts";

describe(RULE, () => {
  it.each([
    ["the public api root", "@api", USE_CASE],
    ["the public signer", "@api/SignerFoo", USE_CASE],
    ["the default signer", "@internal/DefaultSignerFoo", USE_CASE],
    ["a use case", "@internal/use-cases/FooUseCase", APP_BINDER],
    [
      "an eth-layout use case",
      "@internal/address/use-case/GetAddressUseCase",
      TASK,
    ],
    ["an eth-layout use case folder", "@internal/address/use-case", TASK],
    [
      "the public signer, in an eth-layout use case",
      "@api/SignerFoo",
      ETH_USE_CASE,
    ],
    ["the app binder", "@internal/app-binder/FooAppBinder", DEVICE_ACTION],
    [
      "a device action",
      "@internal/app-binder/device-action/Foo/FooDeviceAction",
      TASK,
    ],
  ])("reports %s imported from below", async (_, source, filePath) => {
    const messages = await lintKit(importOf(source), filePath);

    expect(ruleIds(messages)).toContain(RULE);
  });

  it.each([
    [
      "a use case importing the app binder",
      "@internal/app-binder/FooAppBinder",
      USE_CASE,
    ],
    [
      "a device action importing a task",
      "@internal/app-binder/task/FooTask",
      DEVICE_ACTION,
    ],
    [
      "a task importing a command",
      "@internal/app-binder/command/FooCommand",
      TASK,
    ],
  ])("accepts %s", async (_, source, filePath) => {
    const messages = await lintKit(importOf(source), filePath);

    expect(ruleIds(messages)).not.toContain(RULE);
  });

  it("accepts a type import from above", async () => {
    const messages = await lintKit(
      'import { type Signature } from "@api/index";\nexport type Y = Signature;\n',
      TASK,
    );

    expect(ruleIds(messages)).not.toContain(RULE);
  });

  it.each([
    "src/internal/use-cases/FooUseCase.test.ts",
    "src/internal/use-cases/__tests__/helpers.ts",
    "src/internal/use-cases/__mocks__/FooUseCase.ts",
    "src/internal/use-cases/__fixtures__/foo.ts",
  ])("ignores test files: %s", async (filePath) => {
    const messages = await lintKit(importOf("@api/SignerFoo"), filePath);

    expect(ruleIds(messages)).not.toContain(RULE);
  });
});
