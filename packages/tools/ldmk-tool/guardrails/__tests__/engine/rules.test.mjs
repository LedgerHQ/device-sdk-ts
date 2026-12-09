import { createRequire } from "node:module";

import { describe, expect, it } from "vitest";

const require = createRequire(import.meta.url);
const {
  createRules,
  isExcepted,
  parseExceptions,
} = require("../../domain/rules.cjs");

const checks = {
  "report-files": (pkg, { paths }) => paths,
  "report-async": async () => [{ path: "a.ts", detail: "why" }],
};
const spec = (overrides = {}) => ({
  id: "tree/x",
  why: "Why.",
  fix: "Fix.",
  check: { kind: "report-files", paths: [] },
  ...overrides,
});
const pkg = {
  dir: "packages/foo",
  name: "foo",
  role: "kit",
  files: ["src/a.ts"],
};

describe("createRules", () => {
  it.each(["id", "why", "fix"])("refuses a rule without %s", (field) => {
    expect(() => createRules([spec({ [field]: "" })], checks, [])).toThrow(
      `missing "${field}"`,
    );
  });

  it("refuses an unknown check kind", () => {
    expect(() =>
      createRules([spec({ check: { kind: "nope" } })], checks, []),
    ).toThrow('tree/x: unknown check kind "nope"');
  });

  it("refuses a rule defined twice", () => {
    expect(() => createRules([spec(), spec()], checks, [])).toThrow(
      "tree/x: defined twice",
    );
  });

  it("refuses an unknown role in appliesTo or in a `when` of the check", () => {
    expect(() =>
      createRules([spec({ appliesTo: { role: "nope" } })], checks, ["kit"]),
    ).toThrow('unknown role "nope"');
    const when = { kind: "report-files", paths: [{ when: { role: "nope" } }] };
    expect(() => createRules([spec({ check: when })], checks, ["kit"])).toThrow(
      'unknown role "nope"',
    );
  });

  it("turns what a check returns into findings", async () => {
    const [rule] = createRules(
      [
        spec({
          check: {
            kind: "report-files",
            paths: ["src/a.ts", "package.json#a", "src/missing.ts"],
          },
        }),
      ],
      checks,
      [],
    );

    expect(await rule.check(pkg, {})).toEqual([
      {
        rule: "tree/x",
        package: "foo",
        path: "src/a.ts",
        detail: undefined,
        file: "packages/foo/src/a.ts",
      },
      // Not a file of the package: the annotation points at its manifest.
      {
        rule: "tree/x",
        package: "foo",
        path: "package.json#a",
        detail: undefined,
        file: "packages/foo/package.json",
      },
      {
        rule: "tree/x",
        package: "foo",
        path: "src/missing.ts",
        detail: undefined,
        file: "packages/foo/package.json",
      },
    ]);
  });

  it("awaits an async check", async () => {
    const [rule] = createRules(
      [spec({ check: { kind: "report-async" } })],
      checks,
      [],
    );

    expect(await rule.check(pkg, {})).toMatchObject([
      { path: "a.ts", detail: "why" },
    ]);
  });

  it("applies a rule by its appliesTo", () => {
    const [rule] = createRules([spec({ appliesTo: { role: "kit" } })], checks, [
      "kit",
    ]);

    expect(rule.appliesTo(pkg)).toBe(true);
    expect(rule.appliesTo({ ...pkg, role: null })).toBe(false);
  });
});

describe("parseExceptions", () => {
  const ids = ["tree/x"];
  const valid = { rule: "tree/x", path: "src/*.ts", reason: "Why." };

  it("has nothing to say without a config", () => {
    expect(parseExceptions(null, ids)).toEqual({
      exceptions: [],
      problems: [],
    });
  });

  it("keeps the valid entries and reports the others", () => {
    const invalid = { rule: "tree/x", path: "a" };

    expect(parseExceptions({ exceptions: [valid, invalid] }, ids)).toEqual({
      exceptions: [valid],
      problems: [
        { path: "guardrails.config.mjs", detail: JSON.stringify(invalid) },
      ],
    });
  });
});

describe("isExcepted", () => {
  const exceptions = [{ rule: "tree/x", path: "src/**/*.ts", reason: "Why." }];

  it.each([
    [{ rule: "tree/x", path: "src/a/b.ts" }, true],
    [{ rule: "tree/x", path: "lib/a.ts" }, false],
    [{ rule: "tree/y", path: "src/a.ts" }, false],
  ])("%j → %s", (finding, expected) => {
    expect(isExcepted(finding, exceptions)).toBe(expected);
  });

  it("matches a path exactly too", () => {
    const exact = [
      { rule: "deps/x", path: "package.json#@scope/a", reason: "Why." },
    ];

    expect(
      isExcepted({ rule: "deps/x", path: "package.json#@scope/a" }, exact),
    ).toBe(true);
  });
});
