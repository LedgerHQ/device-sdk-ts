// A workspace package, the facts rules select it on, and the `appliesTo` /
// `when` matcher of rules.json.
const { basename, matchesGlob } = require("node:path").posix;

const TEST_FOLDERS = [
  "__tests__",
  "__mocks__",
  "__fixtures__",
  "__test-utils__",
];

// Any glob matches and no "!glob" does.
const matchesGlobs = (dir, globs) =>
  globs.some((glob) => !glob.startsWith("!") && matchesGlob(dir, glob)) &&
  !globs.some(
    (glob) => glob.startsWith("!") && matchesGlob(dir, glob.slice(1)),
  );

const isGlobList = (value) =>
  Array.isArray(value) &&
  value.length > 0 &&
  value.every((glob) => typeof glob === "string" && glob !== "");

// The `roles` and `apps` of the rules file: what a package is, from its path.
const createLayout = ({ roles = {}, apps = [] } = {}) => {
  for (const [role, globs] of Object.entries(roles)) {
    if (!isGlobList(globs))
      throw new Error(`roles.${role}: not a list of globs`);
  }
  if (apps.length > 0 && !isGlobList(apps)) {
    throw new Error("apps: not a list of globs");
  }
  return {
    roles: Object.keys(roles),
    // A package with no role only gets the rules that don't select on one.
    roleOf(dir) {
      const found = Object.keys(roles).filter((role) =>
        matchesGlobs(dir, roles[role]),
      );
      if (found.length > 1) {
        throw new Error(`${dir}: has two roles, ${found.join(" and ")}`);
      }
      return found[0] ?? null;
    },
    isApp: (dir) => matchesGlobs(dir, apps),
  };
};

// Production source: .ts/.tsx under src/, no tests and no test helpers.
const isSourceFile = (file) =>
  file.startsWith("src/") &&
  /\.tsx?$/.test(file) &&
  !/\.test\.tsx?$/.test(file) &&
  !file.split("/").some((segment) => TEST_FOLDERS.includes(segment));

// `files` are relative to the package. `guardrailsConfig` is the default export
// of its guardrails.config.mjs, or null without one.
const createPackage = (
  { dir, manifest, files, guardrailsConfig = null },
  layout,
) => ({
  dir,
  name: manifest.name,
  folder: basename(dir),
  role: layout.roleOf(dir),
  private: manifest.private === true,
  isApp: layout.isApp(dir),
  manifest,
  dependencies: {
    runtime: manifest.dependencies ?? {},
    peer: manifest.peerDependencies ?? {},
    dev: manifest.devDependencies ?? {},
  },
  files,
  sourceFiles: files.filter(isSourceFile),
  guardrailsConfig,
});

// Every key must match; a list matches any of its values; `anyOf` matches
// any of its matchers. A missing or empty matcher matches every package.
const FACTS = ["role", "folder", "private", "isApp"];

const matches = (pkg, matcher = {}) =>
  Object.entries(matcher).every(([key, expected]) =>
    key === "anyOf"
      ? expected.some((inner) => matches(pkg, inner))
      : [expected].flat().includes(pkg[key]),
  );

// `roles` are the role names the layout declares.
const validateMatcher = (matcher = {}, where, roles) => {
  for (const [key, value] of Object.entries(matcher)) {
    if (key === "anyOf") {
      value.forEach((inner) => validateMatcher(inner, where, roles));
    } else if (!FACTS.includes(key)) {
      throw new Error(
        `${where}: unknown package fact "${key}" (use ${FACTS.join(", ")} or anyOf)`,
      );
    } else if (key === "role") {
      const unknown = [value].flat().find((role) => !roles.includes(role));
      if (unknown !== undefined) {
        throw new Error(
          `${where}: unknown role "${unknown}" (use ${roles.join(", ")})`,
        );
      }
    }
  }
};

module.exports = {
  createLayout,
  createPackage,
  matches,
  matchesGlobs,
  validateMatcher,
};
