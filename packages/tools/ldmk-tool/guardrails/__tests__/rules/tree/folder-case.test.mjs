import { describe, expect, it } from "vitest";

import { makeComplete, reportOf } from "../../helpers.mjs";

const RULE = "tree/folder-case";
const DA = "src/internal/app-binder/device-action";

describe(RULE, () => {
  it.each([
    ["src/internal/appBinder/Foo.ts", "src/internal/appBinder"],
    ["src/internal/app_binder/Foo.ts", "src/internal/app_binder"],
    ["src/internal/Utils/Foo.ts", "src/internal/Utils"],
  ])("reports the folder of %s", async (file, folder) => {
    expect(await reportOf(RULE, makeComplete({ files: [file] }))).toEqual([
      folder,
    ]);
  });

  it.each([
    "src/internal/app-binder/Foo.ts",
    `${DA}/SignTransaction/SignTransactionDeviceAction.ts`,
    "src/internal/__tests__/Foo.ts",
  ])("accepts the folder of %s", async (file) => {
    expect(await reportOf(RULE, makeComplete({ files: [file] }))).toEqual([]);
  });

  it("allows PascalCase only for device action folders", async () => {
    const pkg = makeComplete({
      files: ["src/internal/app-binder/task/SignTransaction/Foo.ts"],
    });

    expect(await reportOf(RULE, pkg)).toEqual([
      "src/internal/app-binder/task/SignTransaction",
    ]);
  });
});
