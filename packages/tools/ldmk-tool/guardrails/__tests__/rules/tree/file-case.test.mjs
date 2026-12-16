import { describe, expect, it } from "vitest";

import { makeComplete, reportOf } from "../../helpers.mjs";

const RULE = "tree/file-case";

describe(RULE, () => {
  it.each([
    "src/internal/get-address.ts",
    "src/internal/get_address.ts",
    "src/internal/Foo.bar-baz.ts",
  ])("reports %s", async (file) => {
    expect(await reportOf(RULE, makeComplete({ files: [file] }))).toEqual([
      file,
    ]);
  });

  it.each([
    "src/internal/GetAddress.ts",
    "src/internal/apdu.ts",
    "src/internal/Foo.schema.ts",
    "src/api/types.d.ts",
    "src/internal/get-address.test.ts",
  ])("accepts %s", async (file) => {
    expect(await reportOf(RULE, makeComplete({ files: [file] }))).toEqual([]);
  });
});
