// Shared by the guardrails tests: packages built by the real domain code from
// the real rules.json, a fake workspace, a runner for one rule, and throwaway
// repos on disk for the adapters.
import { execFileSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const { runGuardrails } = require("../application/runGuardrails.cjs");
const { createLayout, createPackage } = require("../domain/package.cjs");
const { createRules } = require("../domain/rules.cjs");
const { loadConfig } = require("../index.cjs");

export const RULES_FILE = join(import.meta.dirname, "..", "rules.json");
export const { config, checks } = loadConfig(RULES_FILE);
export const layout = createLayout(config);
export const loadRules = () => createRules(config.rules, checks, layout.roles);

export const KIT = "packages/signer/signer-foo";
export const TRANSPORT = "packages/transport/web-hid";

const SCRIPTS = Object.fromEntries(
  ["build", "lint", "prettier", "test", "typecheck"].map((name) => [name, "x"]),
);
const CORE = { "@ledgerhq/device-management-kit": "workspace:^" };

// What a kit or transport needs to pass every rule.
const COMPLETE = {
  [KIT]: {
    files: [
      "README.md",
      "CHANGELOG.md",
      "src/index.ts",
      "src/api/index.ts",
      "src/api/SignerFooBuilder.ts",
      "src/internal/DefaultSignerFoo.ts",
      "src/internal/app-binder/FooAppBinder.ts",
    ],
    manifest: { scripts: SCRIPTS, exports: { ".": "./lib/index.js" } },
  },
  [TRANSPORT]: {
    files: [
      "README.md",
      "CHANGELOG.md",
      "src/index.ts",
      "src/api/transport/WebHidTransport.ts",
      "src/api/transport/WebHidApduSender.ts",
      "src/api/model/Errors.ts",
    ],
    manifest: { scripts: SCRIPTS, exports: { ".": "./lib/index.js" } },
  },
};

export const makePackage = ({
  dir,
  name = `@ledgerhq/${basename(dir)}`,
  manifest = {},
  files = [],
  guardrailsConfig = null,
}) =>
  createPackage(
    {
      dir,
      manifest: {
        name,
        peerDependencies: CORE,
        devDependencies: CORE,
        ...manifest,
      },
      files,
      guardrailsConfig,
    },
    layout,
  );

// A kit (or, with `dir: TRANSPORT`, a transport) that passes every rule:
// `files` are added to it and `manifest` is merged into its package.json.
export const makeComplete = ({
  dir = KIT,
  files = [],
  manifest = {},
  ...rest
} = {}) =>
  makePackage({
    dir,
    files: [...COMPLETE[dir].files, ...files],
    manifest: { ...COMPLETE[dir].manifest, ...manifest },
    ...rest,
  });

// The release config of a kit: an alias that leads to it, and a display name.
export const releaseConfigOf = (name, { alias = true, display = true } = {}) =>
  [
    alias ? `const ALIASES = { foo: "${name}" };` : "",
    display ? `const DISPLAY_NAMES = { "${name}": "Foo" };` : "",
  ].join("\n");

// The repo files tree/registered reads, with the kit at KIT registered.
export const REGISTERED = {
  "agent-files/scripts/release/config.cjs": releaseConfigOf(
    "@ledgerhq/signer-foo",
  ),
  "apps/sample/package.json": JSON.stringify({
    dependencies: { "@ledgerhq/signer-foo": "workspace:^" },
  }),
  "apps/docs/content/docs/references/signers/foo.mdx": "",
};

export const makeWorkspace = ({
  packages = [],
  files = REGISTERED,
  changedFiles = null,
  addedFiles = null,
  toolChanged = false,
  importCycles = async () => ({ cycles: [], unresolved: [] }),
} = {}) => ({
  packages,
  changedFiles,
  addedFiles: addedFiles && new Set(addedFiles),
  toolChanged,
  hasFile: (file) => file in files,
  readText: (file) => files[file] ?? null,
  importCycles,
});

// What one rule reports on `pkg`, as "path" or "path (detail)". It goes
// through the real use case with every rule of rules.json loaded, so the
// package's exceptions are read as in a real run.
export const reportOf = async (ruleId, pkg, workspace = {}) => {
  const { findings } = await runGuardrails(
    {
      readWorkspace: async () =>
        makeWorkspace({ packages: [pkg], ...workspace }),
      loadRules,
    },
    { packageDir: pkg.dir },
  );
  return findings
    .filter((finding) => finding.rule === ruleId)
    .map(({ path, detail }) => (detail ? `${path} (${detail})` : path));
};

// A throwaway folder with `files` ({ path: content }); objects are written
// as JSON. Remove it with removeDir. Its real path, as git gives the repo
// root: on macOS the temp folder is behind a symlink.
export const makeDir = (files = {}) => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "guardrails-")));
  writeFiles(root, files);
  return root;
};

export const writeFiles = (root, files) => {
  for (const [file, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    const text =
      typeof content === "string" ? content : JSON.stringify(content, null, 2);
    writeFileSync(join(root, file), text);
  }
};

export const removeDir = (root) =>
  rmSync(root, { recursive: true, force: true });

// git in `root`, with an identity and no signing, so it runs anywhere.
export const git = (root, ...args) =>
  execFileSync(
    "git",
    [
      "-c",
      "user.name=test",
      "-c",
      "user.email=test@example.com",
      "-c",
      "commit.gpgsign=false",
      ...args,
    ],
    { cwd: root, encoding: "utf8" },
  );

// A throwaway git repo holding `files`, all committed.
export const makeRepo = (files) => {
  const root = makeDir(files);
  git(root, "init", "-q");
  git(root, "add", "-A");
  git(root, "commit", "-q", "-m", "init");
  return root;
};
