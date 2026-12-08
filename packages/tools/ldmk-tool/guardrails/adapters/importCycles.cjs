// Runtime import cycles inside one package, found with dependency-cruiser on
// its src/ folder and its own tsconfig paths (@api/*, @internal/*, …).
const fs = require("node:fs");
const path = require("node:path");

const cruiseOptions = {
  // Without validate, cruise() runs no rules and reports no cycles.
  validate: true,
  // Keeps type-only imports in the graph, marked "type-only", so the rule
  // can skip them: they are erased at build time and can't break loading.
  tsPreCompilationDeps: true,
  doNotFollow: { path: "node_modules" },
  ruleSet: {
    forbidden: [
      {
        name: "no-circular",
        severity: "error",
        from: {},
        to: {
          circular: true,
          viaOnly: { dependencyTypesNot: ["type-only"] },
        },
      },
    ],
  },
};

// `files` are the package's production source files, relative to it: cycles
// through a test file are not reported. Returns each cycle once, as its chain
// of files, and the local imports that could not be resolved (a cycle through
// one of them would be missed without a word).
const findImportCycles = async (root, { dir, sourceFiles }) => {
  const { cruise } = await import("dependency-cruiser");
  const { default: extractTSConfig } = await import(
    "dependency-cruiser/config-utl/extract-ts-config"
  );
  const baseDir = path.join(root, dir);
  const tsConfigFile = path.join(baseDir, "tsconfig.json");
  const tsConfig = fs.existsSync(tsConfigFile)
    ? extractTSConfig(tsConfigFile)
    : undefined;
  const { output } = await cruise(
    ["src"],
    {
      ...cruiseOptions,
      baseDir,
      ...(tsConfig ? { tsConfig: { fileName: tsConfigFile } } : {}),
    },
    undefined,
    tsConfig ? { tsConfig } : undefined,
  );

  const production = new Set(sourceFiles);
  const cycles = new Map();
  for (const violation of output.summary.violations) {
    if (violation.rule.name !== "no-circular") continue;
    const chain = [violation.from, ...violation.cycle.map(({ name }) => name)];
    if (!chain.every((file) => production.has(file))) continue;
    const key = [...new Set(chain)].sort().join(" ");
    if (!cycles.has(key)) cycles.set(key, chain);
  }

  const aliases = Object.keys(tsConfig?.options.paths ?? {}).map((alias) =>
    alias.replace(/\*$/, ""),
  );
  const isLocal = (specifier) =>
    specifier.startsWith(".") ||
    aliases.some((alias) => specifier.startsWith(alias));
  const unresolved = output.modules
    .filter((module) => production.has(module.source))
    .flatMap((module) =>
      module.dependencies
        .filter((dep) => dep.couldNotResolve && isLocal(dep.module))
        .map((dep) => ({ file: module.source, specifier: dep.module })),
    );

  return { cycles: [...cycles.values()], unresolved };
};

module.exports = { findImportCycles };
