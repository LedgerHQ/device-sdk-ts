import { describe, expect, it } from "vitest";

import {
  KIT,
  makeComplete,
  makePackage,
  reportOf,
  TRANSPORT,
} from "../../helpers.mjs";

const RULE = "tree/required";

const without = (dir, file) => {
  const pkg = makeComplete({ dir });
  return makePackage({
    dir,
    manifest: pkg.manifest,
    files: pkg.files.filter((f) => f !== file),
  });
};

describe(RULE, () => {
  it.each([
    ["src/index.ts", "src/index.ts (expected one, found 0)"],
    [
      "src/api/SignerFooBuilder.ts",
      "src/api/Signer*Builder.ts (expected one, found 0)",
    ],
    [
      "src/internal/app-binder/FooAppBinder.ts",
      "src/internal/app-binder/*AppBinder.ts (expected at least one, found 0)",
    ],
  ])("reports a kit without %s", async (file, finding) => {
    expect(await reportOf(RULE, without(KIT, file))).toEqual([finding]);
  });

  it("reports two signer builders", async () => {
    const pkg = makeComplete({ files: ["src/api/SignerBarBuilder.ts"] });

    expect(await reportOf(RULE, pkg)).toEqual([
      "src/api/Signer*Builder.ts (expected one, found 2)",
    ]);
  });

  it("does not count test files", async () => {
    const pkg = makePackage({
      dir: KIT,
      manifest: makeComplete().manifest,
      files: [
        ...without(KIT, "src/internal/DefaultSignerFoo.ts").files,
        "src/internal/DefaultSignerFoo.test.ts",
      ],
    });

    expect(await reportOf(RULE, pkg)).toEqual([
      "src/internal/DefaultSigner*.ts (expected one, found 0)",
    ]);
  });

  it("reports a USB or BLE transport without an ApduSender", async () => {
    const pkg = without(TRANSPORT, "src/api/transport/WebHidApduSender.ts");

    expect(await reportOf(RULE, pkg)).toEqual([
      "src/**/*ApduSender.ts (expected at least one, found 0)",
    ]);
  });

  it("does not ask other transports for an ApduSender", async () => {
    const pkg = makePackage({
      dir: "packages/transport/speculos",
      files: ["src/index.ts", "src/api/SpeculosTransport.ts"],
    });

    expect(await reportOf(RULE, pkg)).toEqual([]);
  });

  it("skips packages without a role", async () => {
    expect(await reportOf(RULE, makePackage({ dir: "packages/foo" }))).toEqual(
      [],
    );
  });
});
