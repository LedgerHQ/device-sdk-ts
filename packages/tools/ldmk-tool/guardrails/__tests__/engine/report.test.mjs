import { createRequire } from "node:module";

import { describe, expect, it } from "vitest";

const require = createRequire(import.meta.url);
const { formatReport } = require("../../adapters/report.cjs");

const rules = [
  { id: "tree/x", why: "Why x.", fix: "Fix x." },
  { id: "deps/y", why: "Why y.", fix: "Fix y." },
];
const finding = (rule, pkg, path, detail) => ({
  rule,
  package: pkg,
  path,
  detail,
  file: `packages/${pkg}/${path}`,
});

describe("formatReport", () => {
  it("says so when there is nothing to report", () => {
    expect(formatReport([], rules, { docs: "README.md" })).toBe(
      "Guardrails: no findings",
    );
  });

  it("prints one sorted block per package and rule", () => {
    const report = formatReport(
      [
        finding("tree/x", "b", "src/a.ts"),
        finding("tree/x", "a", "src/z.ts", "detail"),
        finding("tree/x", "a", "src/m.ts"),
      ],
      rules,
      { docs: "README.md" },
    );

    expect(report).toBe(
      [
        "✖ tree/x  a",
        "    src/m.ts",
        "    src/z.ts (detail)",
        "  Why:  Why x.",
        "  Fix:  Fix x.",
        "  Docs: README.md#tree-x",
        "",
        "✖ tree/x  b",
        "    src/a.ts",
        "  Why:  Why x.",
        "  Fix:  Fix x.",
        "  Docs: README.md#tree-x",
        "",
        "Guardrails: 3 finding(s)",
      ].join("\n"),
    );
  });

  it("leaves out the docs line without docs", () => {
    const report = formatReport(
      [finding("deps/y", "a", "package.json#b")],
      rules,
      {},
    );

    expect(report).not.toContain("Docs:");
  });

  it("adds a GitHub annotation per finding, escaped", () => {
    const report = formatReport(
      [finding("tree/x", "a", "src/a.ts", "50%\nmore")],
      rules,
      {
        docs: "README.md",
        githubActions: true,
      },
    );

    expect(report).toContain(
      "::error file=packages/a/src/a.ts,title=tree/x::src/a.ts (50%25%0Amore): Why x. Fix x.",
    );
  });
});
