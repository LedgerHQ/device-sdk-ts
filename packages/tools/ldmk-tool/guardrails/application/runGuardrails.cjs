// The use case: check the selected packages against every rule. Its inputs
// are given by the composition root (../index.cjs):
//   readWorkspace({ base }) → Promise<{ packages, changedFiles, addedFiles, hasFile, readText, importCycles }>
//   loadRules() → rules, as made by domain/rules.cjs
const { isExcepted, parseExceptions } = require("../domain/rules.cjs");

// The rules that apply to one package, minus what its exceptions cover.
const checkPackage = async (pkg, rules, context) => {
  const { exceptions } = parseExceptions(pkg.guardrailsConfig, context.ruleIds);
  const results = await Promise.all(
    rules
      .filter((rule) => rule.appliesTo(pkg))
      .map((rule) => rule.check(pkg, context)),
  );
  return results.flat().filter((finding) => !isExcepted(finding, exceptions));
};

// The one at `packageDir`; with `affected`, those with a changed file (all of
// them when the tool itself changed); else all.
const selectPackages = (workspace, { packageDir, affected, toolDir }) => {
  if (packageDir) {
    const selected = workspace.packages.filter((pkg) => pkg.dir === packageDir);
    if (selected.length === 0) {
      throw new Error(`No workspace package at "${packageDir}"`);
    }
    return selected;
  }
  const changed = workspace.changedFiles;
  if (
    !affected ||
    !changed ||
    changed.some((file) => file.startsWith(toolDir))
  ) {
    return workspace.packages;
  }
  return workspace.packages.filter((pkg) =>
    changed.some((file) => file.startsWith(`${pkg.dir}/`)),
  );
};

const runGuardrails = async (
  { readWorkspace, loadRules, toolDir },
  { packageDir, affected = false, base } = {},
) => {
  const rules = loadRules();
  const workspace = await readWorkspace({ base });
  const context = { workspace, ruleIds: rules.map((rule) => rule.id) };
  const findings = [];
  // One package at a time: an import cycle check holds a whole import graph.
  for (const pkg of selectPackages(workspace, {
    packageDir,
    affected,
    toolDir,
  })) {
    findings.push(...(await checkPackage(pkg, rules, context)));
  }
  return { rules, findings };
};

module.exports = { runGuardrails };
