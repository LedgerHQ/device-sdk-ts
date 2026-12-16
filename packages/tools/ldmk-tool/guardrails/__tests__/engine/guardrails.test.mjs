// The whole command, as index.cjs wires it, on throwaway repos with their own
// rules file: what another repo would do.
import { createRequire } from "node:module";
import { join } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { makeRepo, removeDir, writeFiles } from "../helpers.mjs";

const require = createRequire(import.meta.url);
const { guardrails } = require("../../index.cjs");

const RULE = {
  id: "deps/no-duplicate-kind",
  appliesTo: { role: "lib" },
  why: "Why.",
  fix: "Fix.",
  check: { kind: "no-duplicate-dependency" },
};
const duplicate = { dependencies: { a: "1" }, peerDependencies: { a: "1" } };

let root;
afterEach(() => removeDir(root));

const repoWith = (rulesFile, files = {}) => {
  root = makeRepo({
    "package.json": { workspaces: ["libs/*", "tools/*"] },
    "libs/one/package.json": { name: "one", ...duplicate },
    "tools/t/package.json": { name: "t", ...duplicate },
    "guardrails/rules.json": rulesFile,
    ...files,
  });
  return join(root, "guardrails/rules.json");
};

describe("guardrails", () => {
  it("runs a repo's own rules file, on the packages with the role", async () => {
    const configFile = repoWith({
      roles: { lib: ["libs/*"] },
      docs: "https://example.com/rules",
      rules: [RULE],
    });

    const result = await guardrails({ cwd: root, configFile });

    expect(result.exitCode).toBe(1);
    expect(result.findings.map((finding) => finding.package)).toEqual(["one"]);
    expect(result.output).toContain(
      "Docs: https://example.com/rules#deps-no-duplicate-kind",
    );
  });

  it("exits 0 with no findings", async () => {
    const configFile = repoWith({
      roles: { lib: ["nothing/*"] },
      rules: [RULE],
    });

    expect(await guardrails({ cwd: root, configFile })).toMatchObject({
      exitCode: 0,
      output: "Guardrails: no findings",
    });
  });

  it("adds the check kinds of the modules it lists, next to the rules file", async () => {
    const configFile = repoWith(
      {
        checks: ["./checks.cjs"],
        rules: [
          {
            id: "tree/named",
            why: "W.",
            fix: "F.",
            check: { kind: "named", name: "t" },
          },
        ],
      },
      {
        "guardrails/checks.cjs":
          "module.exports = { named: (pkg, { name }) => (pkg.name === name ? ['package.json'] : []) };\n",
      },
    );

    const { findings } = await guardrails({ cwd: root, configFile });

    expect(findings.map((finding) => finding.package)).toEqual(["t"]);
  });

  it("refuses a check module that redefines a check kind", async () => {
    const configFile = repoWith(
      { checks: ["./checks.cjs"], rules: [] },
      {
        "guardrails/checks.cjs":
          "module.exports = { 'file-case': () => [] };\n",
      },
    );

    await expect(guardrails({ cwd: root, configFile })).rejects.toThrow(
      'check kind "file-case" exists',
    );
  });

  it("refuses a rule with a role the rules file doesn't declare", async () => {
    const configFile = repoWith({ rules: [RULE] });

    await expect(guardrails({ cwd: root, configFile })).rejects.toThrow(
      'unknown role "lib"',
    );
  });

  it("finds import cycles on disk, through the workspace", async () => {
    const configFile = repoWith(
      {
        roles: { lib: ["libs/*"] },
        rules: [
          {
            ...RULE,
            id: "layers/no-circular",
            check: { kind: "no-runtime-cycles" },
          },
        ],
      },
      {
        "libs/one/src/a.ts":
          'import { b } from "./b";\nexport const a = () => b;\n',
        "libs/one/src/b.ts":
          'import { a } from "./a";\nexport const b = () => a;\n',
      },
    );

    const { findings } = await guardrails({ cwd: root, configFile });

    expect(findings).toMatchObject([
      { rule: "layers/no-circular", package: "one", path: "src/a.ts" },
    ]);
  });

  it("checks everything with affected when the rules file changed", async () => {
    const configFile = repoWith({
      roles: { lib: ["libs/*", "tools/*"] },
      rules: [RULE],
    });
    writeFiles(root, {
      "guardrails/rules.json": {
        roles: { lib: ["libs/*", "tools/*"] },
        docs: "x",
        rules: [RULE],
      },
    });

    const { findings } = await guardrails({
      cwd: root,
      configFile,
      affected: true,
      base: "HEAD",
    });

    expect(findings.map((finding) => finding.package).sort()).toEqual([
      "one",
      "t",
    ]);
  });
});
