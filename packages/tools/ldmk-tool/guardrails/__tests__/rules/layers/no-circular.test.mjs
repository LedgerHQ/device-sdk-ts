// Runs dependency-cruiser for real, on a small kit written to disk.
import { createRequire } from "node:module";

import { afterEach, describe, expect, it } from "vitest";

import {
  KIT,
  makeComplete,
  makeDir,
  removeDir,
  reportOf,
} from "../../helpers.mjs";

const require = createRequire(import.meta.url);
const { findImportCycles } = require("../../../adapters/importCycles.cjs");

const RULE = "layers/no-circular";
const TSCONFIG = {
  compilerOptions: {
    baseUrl: ".",
    module: "esnext",
    moduleResolution: "bundler",
    paths: { "@internal/*": ["./src/internal/*"] },
  },
};

let root;
afterEach(() => removeDir(root));

// The kit's files on disk, and what the rule reports on them.
const cyclesIn = async (sources, { tsconfig = TSCONFIG } = {}) => {
  root = makeDir({
    ...(tsconfig && { [`${KIT}/tsconfig.json`]: tsconfig }),
    ...Object.fromEntries(
      Object.entries(sources).map(([file, code]) => [`${KIT}/${file}`, code]),
    ),
  });
  const pkg = makeComplete({ files: Object.keys(sources) });
  return reportOf(RULE, pkg, {
    importCycles: (target) => findImportCycles(root, target),
  });
};

describe(RULE, () => {
  it("reports a runtime cycle once, from its first file", async () => {
    const report = await cyclesIn({
      "src/internal/a.ts":
        'import { b } from "./b";\nexport const a = () => b;\n',
      "src/internal/b.ts":
        'import { a } from "@internal/a";\nexport const b = () => a;\n',
    });

    expect(report).toHaveLength(1);
    expect(report[0]).toMatch(
      /^src\/internal\/[ab]\.ts \(src\/internal\/[ab]\.ts → /,
    );
  });

  it("accepts a cycle through a type-only import", async () => {
    const report = await cyclesIn({
      "src/internal/a.ts":
        'import { b } from "./b";\nexport const a = () => b;\n',
      "src/internal/b.ts":
        'import type { a } from "./a";\nexport const b = (x: typeof a) => x;\n',
    });

    expect(report).toEqual([]);
  });

  it("skips a cycle through a test file", async () => {
    const report = await cyclesIn({
      "src/internal/a.ts":
        'import { b } from "./a.test";\nexport const a = () => b;\n',
      "src/internal/a.test.ts":
        'import { a } from "./a";\nexport const b = () => a;\n',
    });

    expect(report).toEqual([]);
  });

  it("reports a local import it can't resolve", async () => {
    const report = await cyclesIn({
      "src/internal/a.ts":
        'import { b } from "@internal/missing";\nexport const a = () => b;\n',
    });

    expect(report).toEqual([
      'src/internal/a.ts (can\'t resolve "@internal/missing", so cycles through it are not checked)',
    ]);
  });

  it("does not report a package import it can't resolve", async () => {
    const report = await cyclesIn({
      "src/internal/a.ts":
        'import { b } from "not-installed";\nexport const a = () => b;\n',
    });

    expect(report).toEqual([]);
  });

  it("finds a relative cycle in a package without a tsconfig", async () => {
    const report = await cyclesIn(
      {
        "src/internal/a.ts":
          'import { b } from "./b";\nexport const a = () => b;\n',
        "src/internal/b.ts":
          'import { a } from "./a";\nexport const b = () => a;\n',
      },
      { tsconfig: null },
    );

    expect(report).toHaveLength(1);
  });
});
