import { createRequire } from "node:module";

import { describe, expect, it } from "vitest";

import { makePackage, makeWorkspace } from "../helpers.mjs";

const require = createRequire(import.meta.url);
const { runGuardrails } = require("../../application/runGuardrails.cjs");
const { createRules } = require("../../domain/rules.cjs");

// One rule that reports every package it applies to.
const loadRules = () =>
  createRules(
    [{ id: "tree/x", why: "W.", fix: "F.", check: { kind: "report-package" } }],
    { "report-package": () => ["src/a.ts"] },
    [],
  );

const a = makePackage({ dir: "packages/a", files: ["src/a.ts"] });
const b = makePackage({ dir: "packages/b", files: ["src/a.ts"] });

const checked = async (workspace, options) => {
  const { findings } = await runGuardrails(
    {
      readWorkspace: async () =>
        makeWorkspace({ packages: [a, b], ...workspace }),
      loadRules,
    },
    options,
  );
  return findings.map((finding) => finding.package);
};

describe("runGuardrails", () => {
  it("checks every package by default", async () => {
    expect(await checked({}, {})).toEqual(["@ledgerhq/a", "@ledgerhq/b"]);
  });

  it("checks one package with packageDir", async () => {
    expect(await checked({}, { packageDir: "packages/b" })).toEqual([
      "@ledgerhq/b",
    ]);
  });

  it("refuses a packageDir that is not a workspace package", async () => {
    await expect(checked({}, { packageDir: "packages/nope" })).rejects.toThrow(
      'No workspace package at "packages/nope"',
    );
  });

  it("checks only the changed packages with affected", async () => {
    const workspace = { changedFiles: ["packages/b/src/a.ts", "README.md"] };

    expect(await checked(workspace, { affected: true })).toEqual([
      "@ledgerhq/b",
    ]);
  });

  it("does not take a change in packages/ab for one in packages/a", async () => {
    const ab = makePackage({ dir: "packages/ab", files: ["src/a.ts"] });

    const { findings } = await runGuardrails(
      {
        readWorkspace: async () =>
          makeWorkspace({
            packages: [a, ab],
            changedFiles: ["packages/ab/src/a.ts"],
          }),
        loadRules,
      },
      { affected: true },
    );

    expect(findings.map((finding) => finding.package)).toEqual([
      "@ledgerhq/ab",
    ]);
  });

  it("checks every package with affected when the tool changed", async () => {
    const workspace = {
      changedFiles: ["packages/b/src/a.ts"],
      toolChanged: true,
    };

    expect(await checked(workspace, { affected: true })).toEqual([
      "@ledgerhq/a",
      "@ledgerhq/b",
    ]);
  });

  it("checks every package with affected but no base", async () => {
    expect(await checked({ changedFiles: null }, { affected: true })).toEqual([
      "@ledgerhq/a",
      "@ledgerhq/b",
    ]);
  });

  it("drops what a package's exceptions cover", async () => {
    const excepted = makePackage({
      dir: "packages/a",
      files: ["src/a.ts"],
      guardrailsConfig: {
        exceptions: [{ rule: "tree/x", path: "src/*.ts", reason: "Why." }],
      },
    });
    const { findings } = await runGuardrails(
      {
        readWorkspace: async () => makeWorkspace({ packages: [excepted, b] }),
        loadRules,
      },
      {},
    );

    expect(findings.map((finding) => finding.package)).toEqual(["@ledgerhq/b"]);
  });
});
