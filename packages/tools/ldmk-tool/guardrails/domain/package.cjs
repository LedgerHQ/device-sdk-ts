// A workspace package, the facts rules select it on, and the `appliesTo` /
// `when` matcher of rules.json.
const { basename } = require("node:path").posix;

const TEST_FOLDERS = [
  "__tests__",
  "__mocks__",
  "__fixtures__",
  "__test-utils__",
];

const roleOf = (dir) => {
  if (/^packages\/signer\/signer-/.test(dir) && !dir.endsWith("signer-utils")) {
    return "signer-kit";
  }
  return dir.startsWith("packages/transport/") ? "transport" : "generic";
};

// Production source: .ts/.tsx under src/, no tests and no test helpers.
const isSourceFile = (file) =>
  file.startsWith("src/") &&
  /\.tsx?$/.test(file) &&
  !/\.test\.tsx?$/.test(file) &&
  !file.split("/").some((segment) => TEST_FOLDERS.includes(segment));

// `files` are relative to the package. `guardrailsConfig` is the default export
// of its guardrails.config.mjs, or null without one.
const createPackage = ({ dir, manifest, files, guardrailsConfig = null }) => ({
  dir,
  name: manifest.name,
  folder: basename(dir),
  role: roleOf(dir),
  private: manifest.private === true,
  isApp: dir.startsWith("apps/"),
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

const validateMatcher = (matcher = {}, where) => {
  for (const [key, value] of Object.entries(matcher)) {
    if (key === "anyOf") {
      value.forEach((inner) => validateMatcher(inner, where));
    } else if (!FACTS.includes(key)) {
      throw new Error(
        `${where}: unknown package fact "${key}" (use ${FACTS.join(", ")} or anyOf)`,
      );
    }
  }
};

module.exports = { createPackage, matches, validateMatcher };
