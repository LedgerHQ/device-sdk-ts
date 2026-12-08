// Reads the workspace from git and the file system: the working tree
// (tracked and untracked files, not ignored ones), so a local run sees
// uncommitted work.
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const { createPackage } = require("../domain/package.cjs");
const { CONFIG_FILE } = require("../domain/rules.cjs");
const { findImportCycles } = require("./importCycles.cjs");

const gitLines = (cwd, args) =>
  execFileSync("git", args, { cwd, encoding: "utf8", maxBuffer: 1 << 28 })
    .split(/\0|\n/)
    .filter(Boolean);

// The `packages:` list of pnpm-workspace.yaml, without a YAML parser.
const workspaceGlobs = (text) => {
  const lines = text.split("\n");
  const globs = [];
  for (const line of lines.slice(lines.indexOf("packages:") + 1)) {
    const match = /^\s+-\s+['"]?([^'"\s]+)['"]?\s*$/.exec(line);
    if (!match) break;
    globs.push(match[1]);
  }
  return globs;
};

// What the change touched, against the merge-base with `base`. Without a
// base, null: every package is checked and tree/tested is skipped.
const changes = (root, base) => {
  if (!base) return { changedFiles: null, addedFiles: null };
  const [mergeBase] = gitLines(root, ["merge-base", base, "HEAD"]);
  const untracked = gitLines(root, [
    "ls-files",
    "--others",
    "--exclude-standard",
  ]);
  const diff = (...flags) =>
    gitLines(root, ["diff", "--name-only", ...flags, mergeBase]);
  return {
    changedFiles: [...diff(), ...untracked],
    addedFiles: new Set([...diff("--diff-filter=A"), ...untracked]),
  };
};

const readWorkspace = async ({ cwd, base }) => {
  const [root] = gitLines(cwd, ["rev-parse", "--show-toplevel"]);
  const readText = (file) => {
    const absolute = path.join(root, file);
    return fs.existsSync(absolute) ? fs.readFileSync(absolute, "utf8") : null;
  };
  const repoFiles = gitLines(root, [
    "ls-files",
    "-z",
    "--cached",
    "--others",
    "--exclude-standard",
  ]).filter((file) => fs.existsSync(path.join(root, file)));

  const globs = workspaceGlobs(readText("pnpm-workspace.yaml") ?? "");
  const packages = [];
  for (const file of repoFiles.filter((f) => f.endsWith("/package.json"))) {
    const dir = path.posix.dirname(file);
    if (!globs.some((glob) => path.posix.matchesGlob(dir, glob))) continue;
    const files = repoFiles
      .filter((repoFile) => repoFile.startsWith(`${dir}/`))
      .map((repoFile) => repoFile.slice(dir.length + 1));
    const configUrl = pathToFileURL(path.join(root, dir, CONFIG_FILE)).href;
    packages.push(
      createPackage({
        dir,
        manifest: JSON.parse(readText(file)),
        files,
        guardrailsConfig: files.includes(CONFIG_FILE)
          ? ((await import(configUrl)).default ?? {})
          : null,
      }),
    );
  }

  const fileSet = new Set(repoFiles);
  return {
    packages,
    ...changes(root, base),
    hasFile: (file) => fileSet.has(file),
    readText,
    importCycles: (pkg) => findImportCycles(root, pkg),
  };
};

module.exports = { readWorkspace };
