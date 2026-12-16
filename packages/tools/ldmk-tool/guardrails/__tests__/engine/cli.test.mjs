// `ldmk-tool guardrails` as CI and people run it, on throwaway repos. It uses
// this repo's rules.json: the CLI has no option for another rules file.
import { spawnSync } from "node:child_process";
import { join } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { makeRepo, removeDir, writeFiles } from "../helpers.mjs";

const CLI = join(import.meta.dirname, "../../../cli.cjs");

let root;
afterEach(() => removeDir(root));

const runWith = (extraEnv, cwd, ...args) => {
  const env = { ...process.env };
  delete env.GITHUB_ACTIONS;
  delete env.TURBO_SCM_BASE;
  Object.assign(env, extraEnv);
  const { status, stdout, stderr } = spawnSync(
    process.execPath,
    [CLI, "guardrails", ...args],
    { cwd, env, encoding: "utf8" },
  );
  return { status, stdout, stderr };
};

const run = (cwd, ...args) => runWith({}, cwd, ...args);

const repo = (files = {}) => {
  root = makeRepo({
    "package.json": { workspaces: ["libs/*"] },
    "libs/one/package.json": { name: "one" },
    ...files,
  });
  return root;
};

describe("ldmk-tool guardrails", () => {
  it.each([
    ["no flag", []],
    ["--repo and --package", ["--repo", "--package", "libs/one"]],
  ])("refuses %s", (_, args) => {
    const { status, stderr } = run(repo(), ...args);

    expect(status).toBe(1);
    expect(stderr).toContain("Usage: ldmk-tool guardrails");
  });

  it("checks --package from inside the package, and exits 1 on findings", () => {
    const { status, stdout } = run(join(repo(), "libs/one"), "--package", ".");

    expect(status).toBe(1);
    expect(stdout).toContain("✖ tree/package-files  one");
  });

  it("checks the whole repo with TURBO_SCM_BASE set, and then runs tree/tested", () => {
    root = makeRepo({
      "package.json": { workspaces: ["packages/signer/*"] },
      "packages/signer/signer-x/package.json": { name: "x" },
    });
    writeFiles(root, {
      "packages/signer/signer-x/src/internal/app-binder/command/FooCommand.ts":
        "",
    });

    const withBase = runWith({ TURBO_SCM_BASE: "HEAD" }, root, "--repo");
    const withoutBase = run(root, "--repo");

    expect(withBase.stdout).toContain("✖ tree/tested  x");
    expect(withoutBase.stdout).not.toContain("tree/tested");
  });

  it("exits 0 with no findings", () => {
    repo();
    writeFiles(root, { "libs/one/README.md": "", "libs/one/CHANGELOG.md": "" });

    const { status, stdout } = run(root, "--repo");

    expect(status).toBe(0);
    expect(stdout.trim()).toBe("Guardrails: no findings");
  });
});
