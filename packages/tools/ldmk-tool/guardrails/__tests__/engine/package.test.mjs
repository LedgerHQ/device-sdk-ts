import { createRequire } from "node:module";

import { describe, expect, it } from "vitest";

const require = createRequire(import.meta.url);
const {
  createLayout,
  createPackage,
  matches,
  validateMatcher,
} = require("../../domain/package.cjs");

const layout = createLayout({
  roles: {
    kit: ["packages/kits/*", "!packages/kits/utils"],
    transport: ["packages/transport/**"],
  },
  apps: ["apps/*"],
});

describe("createLayout", () => {
  it.each([
    ["packages/kits/foo", "kit"],
    ["packages/kits/utils", null],
    ["packages/transport/usb/web", "transport"],
    ["packages/other", null],
  ])("gives %s the role %s", (dir, role) => {
    expect(layout.roleOf(dir)).toBe(role);
  });

  it("finds apps", () => {
    expect(layout.isApp("apps/sample")).toBe(true);
    expect(layout.isApp("packages/kits/foo")).toBe(false);
  });

  it("lists the role names", () => {
    expect(layout.roles).toEqual(["kit", "transport"]);
  });

  it("refuses a package with two roles", () => {
    const twoRoles = createLayout({ roles: { a: ["p/*"], b: ["p/x"] } });

    expect(() => twoRoles.roleOf("p/x")).toThrow("p/x: has two roles, a and b");
  });

  it.each([
    [{ roles: { kit: "packages/*" } }, "roles.kit: not a list of globs"],
    [{ roles: { kit: [] } }, "roles.kit: not a list of globs"],
    [{ apps: "apps/*" }, "apps: not a list of globs"],
  ])("refuses %j", (settings, error) => {
    expect(() => createLayout(settings)).toThrow(error);
  });

  it("gives no role and no app without settings", () => {
    expect(createLayout().roleOf("anything")).toBeNull();
    expect(createLayout().isApp("apps/x")).toBe(false);
  });
});

describe("createPackage", () => {
  const pkg = createPackage(
    {
      dir: "packages/kits/foo",
      manifest: { name: "foo", private: true, dependencies: { a: "1" } },
      files: [
        "package.json",
        "src/index.ts",
        "src/App.tsx",
        "src/index.test.ts",
        "src/__mocks__/x.ts",
        "src/internal/__test-utils__/y.ts",
        "src/style.css",
        "scripts/build.ts",
      ],
    },
    layout,
  );

  it("reads the facts rules select on", () => {
    expect(pkg).toMatchObject({
      name: "foo",
      folder: "foo",
      role: "kit",
      private: true,
      isApp: false,
      guardrailsConfig: null,
    });
  });

  it("keeps production .ts and .tsx files under src/ as source files", () => {
    expect(pkg.sourceFiles).toEqual(["src/index.ts", "src/App.tsx"]);
  });

  it("splits the dependencies by kind", () => {
    expect(pkg.dependencies).toEqual({
      runtime: { a: "1" },
      peer: {},
      dev: {},
    });
  });
});

describe("matches", () => {
  const pkg = { role: "kit", folder: "foo", private: false, isApp: false };

  it.each([
    [undefined, true],
    [{}, true],
    [{ role: "kit" }, true],
    [{ role: ["transport", "kit"] }, true],
    [{ role: "kit", folder: "bar" }, false],
    [{ anyOf: [{ role: "transport" }, { private: false }] }, true],
    [{ anyOf: [{ role: "transport" }, { isApp: true }] }, false],
  ])("%j → %s", (matcher, expected) => {
    expect(matches(pkg, matcher)).toBe(expected);
  });
});

describe("validateMatcher", () => {
  it("refuses an unknown fact", () => {
    expect(() => validateMatcher({ colour: "red" }, "x/y", ["kit"])).toThrow(
      'x/y: unknown package fact "colour"',
    );
  });

  it("refuses an unknown role, even inside anyOf", () => {
    expect(() =>
      validateMatcher({ anyOf: [{ role: ["kit", "nope"] }] }, "x/y", ["kit"]),
    ).toThrow('x/y: unknown role "nope" (use kit)');
  });

  it("accepts known facts and roles", () => {
    expect(() =>
      validateMatcher(
        { role: "kit", private: false, folder: "a", isApp: false },
        "x/y",
        ["kit"],
      ),
    ).not.toThrow();
  });
});
