// Reads throwaway git repos.
import { rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { git, makeRepo, removeDir, writeFiles } from "../helpers.mjs";

const require = createRequire(import.meta.url);
const { readWorkspace } = require("../../adapters/workspace.cjs");
const { createLayout } = require("../../domain/package.cjs");

const layout = createLayout({ roles: { lib: ["libs/*"] } });
const manifest = (name, extra = {}) => ({ name, ...extra });

let root;
afterEach(() => removeDir(root));

const read = (options = {}) => readWorkspace({ cwd: root, layout, ...options });
const dirsOf = (workspace) => workspace.packages.map((pkg) => pkg.dir).sort();

describe("readWorkspace", () => {
  it("finds the packages of pnpm-workspace.yaml, past comments, without the ! ones", async () => {
    root = makeRepo({
      "pnpm-workspace.yaml":
        "packages:\n  # libraries\n  - 'libs/*'\n\n  - \"!libs/skip\" # not this one\n  - tools/*\ncatalog:\n  a: 1\n",
      "libs/one/package.json": manifest("one"),
      "libs/skip/package.json": manifest("skip"),
      "tools/t/package.json": manifest("t"),
      "other/o/package.json": manifest("o"),
    });

    expect(dirsOf(await read())).toEqual(["libs/one", "tools/t"]);
  });

  it.each([
    ["an array", ["libs/*"]],
    ["yarn's object", { packages: ["libs/*"] }],
  ])(
    "finds the packages of package.json workspaces as %s",
    async (_, workspaces) => {
      root = makeRepo({
        "package.json": { workspaces },
        "libs/one/package.json": manifest("one"),
      });

      expect(dirsOf(await read())).toEqual(["libs/one"]);
    },
  );

  it("builds each package with its role, files and guardrails.config.mjs", async () => {
    root = makeRepo({
      "package.json": { workspaces: ["libs/*"] },
      ".gitignore": "lib/\n",
      "libs/one/package.json": manifest("one"),
      "libs/one/src/index.ts": "",
      "libs/one/lib/index.js": "",
      "libs/one/guardrails.config.mjs":
        'export default { exceptions: [{ rule: "tree/x", path: "a", reason: "Why." }] };\n',
    });

    const [pkg] = (await read()).packages;

    expect(pkg).toMatchObject({ name: "one", role: "lib" });
    expect(pkg.files.sort()).toEqual([
      "guardrails.config.mjs",
      "package.json",
      "src/index.ts",
    ]);
    expect(pkg.guardrailsConfig.exceptions).toHaveLength(1);
  });

  it("sees untracked files", async () => {
    root = makeRepo({
      "package.json": { workspaces: ["libs/*"] },
      "libs/one/package.json": manifest("one"),
    });
    writeFiles(root, { "libs/one/src/new.ts": "" });

    const [pkg] = (await read()).packages;

    expect(pkg.files).toContain("src/new.ts");
  });

  it("leaves out a tracked file deleted from the working tree", async () => {
    root = makeRepo({
      "package.json": { workspaces: ["libs/*"] },
      "libs/one/package.json": manifest("one"),
      "libs/one/src/gone.ts": "",
    });
    rmSync(join(root, "libs/one/src/gone.ts"));

    const [pkg] = (await read()).packages;

    expect(pkg.files).toEqual(["package.json"]);
  });

  it("does not give a package the files of libs/<its name>-more", async () => {
    root = makeRepo({
      "package.json": { workspaces: ["libs/*"] },
      "libs/one/package.json": manifest("one"),
      "libs/one-more/package.json": manifest("one-more"),
      "libs/one-more/src/a.ts": "",
    });

    const one = (await read()).packages.find((pkg) => pkg.dir === "libs/one");

    expect(one.files).toEqual(["package.json"]);
  });

  it("has no changes without a base", async () => {
    root = makeRepo({ "package.json": { workspaces: ["libs/*"] } });

    expect(await read()).toMatchObject({
      changedFiles: null,
      addedFiles: null,
      toolChanged: false,
    });
  });

  it("lists the changed and added files against a base", async () => {
    root = makeRepo({
      "package.json": { workspaces: ["libs/*"] },
      "libs/one/package.json": manifest("one"),
      "libs/one/src/a.ts": "",
    });
    writeFileSync(join(root, "libs/one/src/a.ts"), "changed");
    writeFiles(root, { "libs/one/src/b.ts": "" });
    git(root, "add", "libs/one/src/b.ts");
    writeFiles(root, { "libs/one/src/c.ts": "" });

    const workspace = await read({ base: "HEAD" });

    expect(workspace.changedFiles.sort()).toEqual([
      "libs/one/src/a.ts",
      "libs/one/src/b.ts",
      "libs/one/src/c.ts",
    ]);
    expect([...workspace.addedFiles].sort()).toEqual([
      "libs/one/src/b.ts",
      "libs/one/src/c.ts",
    ]);
  });

  it("knows when a tool path changed", async () => {
    root = makeRepo({
      "package.json": { workspaces: ["libs/*"] },
      "tool/rules.json": "{}",
    });
    writeFiles(root, { "tool/rules.json": '{"rules":[]}' });

    expect(
      (await read({ base: "HEAD", toolPaths: [join(root, "tool")] }))
        .toolChanged,
    ).toBe(true);
    expect(
      (await read({ base: "HEAD", toolPaths: [join(root, "other")] }))
        .toolChanged,
    ).toBe(false);
  });

  it("reads repo files", async () => {
    root = makeRepo({
      "package.json": { workspaces: [] },
      "docs/a.md": "hello",
    });

    const workspace = await read();

    expect(workspace.readText("docs/a.md")).toBe("hello");
    expect(workspace.readText("docs/none.md")).toBeNull();
    expect(workspace.hasFile("docs/a.md")).toBe(true);
  });
});
