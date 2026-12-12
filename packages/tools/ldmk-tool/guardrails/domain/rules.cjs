// Rules from rules.json entries, the findings they report, and the
// exceptions a package declares in its guardrails.config.mjs:
//   export default { exceptions: [{ rule, path, reason }] };
const { matchesGlob } = require("node:path").posix;

const { matches, validateMatcher } = require("./package.cjs");

const CONFIG_FILE = "guardrails.config.mjs";

const toFinding = (ruleId, pkg) => (result) => {
  const { path, detail } =
    typeof result === "string" ? { path: result } : result;
  const file = path.split("#")[0];
  return {
    rule: ruleId,
    package: pkg.name,
    path,
    detail,
    // Where a CI annotation points: the file itself, else the manifest.
    file: `${pkg.dir}/${pkg.files.includes(file) ? file : "package.json"}`,
  };
};

// Bad entries fail here, when the rules are loaded, not halfway through a run.
const createRule = (spec, checks, roles) => {
  for (const field of ["id", "why", "fix"]) {
    if (typeof spec[field] !== "string" || spec[field] === "") {
      throw new Error(`${spec.id ?? "A rule"}: missing "${field}"`);
    }
  }
  const { kind, ...params } = spec.check ?? {};
  const check = checks[kind];
  if (!check) throw new Error(`${spec.id}: unknown check kind "${kind}"`);
  validateMatcher(spec.appliesTo, spec.id, roles);
  for (const list of Object.values(params).filter(Array.isArray)) {
    list.forEach((entry) => validateMatcher(entry?.when, spec.id, roles));
  }
  return {
    id: spec.id,
    why: spec.why,
    fix: spec.fix,
    appliesTo: (pkg) => matches(pkg, spec.appliesTo),
    check: async (pkg, context) =>
      (await check(pkg, params, context)).map(toFinding(spec.id, pkg)),
  };
};

// `checks` maps each check kind to its function; `roles` are the role names.
const createRules = (specs, checks, roles) => {
  const rules = specs.map((spec) => createRule(spec, checks, roles));
  const ids = rules.map((rule) => rule.id);
  const duplicate = ids.find((id, index) => ids.indexOf(id) !== index);
  if (duplicate) throw new Error(`${duplicate}: defined twice`);
  return rules;
};

const isValidException = (entry, ruleIds) =>
  ruleIds.includes(entry?.rule) &&
  typeof entry.path === "string" &&
  typeof entry.reason === "string" &&
  entry.reason.trim() !== "";

// The valid exceptions of a config, and a problem for each invalid entry.
const parseExceptions = (config, ruleIds) => {
  if (config === null) return { exceptions: [], problems: [] };
  if (!Array.isArray(config?.exceptions)) {
    return {
      exceptions: [],
      problems: [{ path: CONFIG_FILE, detail: "no exceptions array" }],
    };
  }
  return {
    exceptions: config.exceptions.filter((entry) =>
      isValidException(entry, ruleIds),
    ),
    problems: config.exceptions
      .filter((entry) => !isValidException(entry, ruleIds))
      .map((entry) => ({ path: CONFIG_FILE, detail: JSON.stringify(entry) })),
  };
};

// `path` is matched against the finding's path, as a glob.
const isExcepted = (finding, exceptions) =>
  exceptions.some(
    (exception) =>
      exception.rule === finding.rule &&
      (exception.path === finding.path ||
        matchesGlob(finding.path, exception.path)),
  );

module.exports = { CONFIG_FILE, createRules, parseExceptions, isExcepted };
