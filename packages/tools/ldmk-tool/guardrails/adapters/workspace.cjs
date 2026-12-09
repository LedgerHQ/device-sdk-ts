// Reads the workspace from git and the file system: the working tree
// (tracked and untracked files, not ignored ones), so a local run sees
// uncommitted work.
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const { createPackage, matchesGlobs } = require("../domain/package.cjs");
const { CONFIG_FILE } = require("../domain/rules.cjs");
const { findImportCycles } = require("./importCycles.cjs");

const gitLines = (cwd, args) =>
  execFileSync("git", args, { cwd, encoding: "utf8", maxBuffer: 1 << 28 })
    .split(/\0|\n/)
    .filter(Boolean);

// The block list under `packages:` in pnpm-workspace.yaml, without a YAML
// parser. Blank and comment lines are skipped.
const pnpmGlobs = (text) => {
  const lines = text.split("\n");
  const start = lines.findIndex((line) => /^packages:\s*$/.test(line));
  if (start === -1) return [];
  const globs = [];
  for (const line of lines.slice(start + 1)) {
    if (/^\s*(#.*)?$/.test(line)) continue;
    const match = /^\s+-\s+['"]?([^'"\s#]+)['"]?\s*(#.*)?$/.exec(line);
    if (!match) break;
    globs.push(match[1]);
  }
  return globs;
};

// pnpm-workspace.yaml, else the `workspaces` of the root package.json (npm,
// yarn, bun). A "!glob" leaves packages out.
const workspaceGlobs = (readText) => {
  const pnpm = readText("pnpm-workspace.yaml");
  if (pnpm !== null) return pnpmGlobs(pnpm);
  const { workspaces = [] } = JSON.parse(readText("package.json") ?? "{}");
  return Array.isArray(workspaces) ? workspaces : (workspaces.packages ?? []);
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

// `layout` gives each package its role (domain/package.cjs). `toolPaths` are
// absolute: the tool and its rules, so a change to them re-checks everything.
const readWorkspace = async ({ cwd, base, layout, toolPaths = [] }) => {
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

  const globs = workspaceGlobs(readText);
  const packages = [];
  for (const file of repoFiles.filter((f) => f.endsWith("/package.json"))) {
    const dir = path.posix.dirname(file);
    if (!matchesGlobs(dir, globs)) continue;
    const files = repoFiles
      .filter((repoFile) => repoFile.startsWith(`${dir}/`))
      .map((repoFile) => repoFile.slice(dir.length + 1));
    const configUrl = pathToFileURL(path.join(root, dir, CONFIG_FILE)).href;
    packages.push(
      createPackage(
        {
          dir,
          manifest: JSON.parse(readText(file)),
          files,
          guardrailsConfig: files.includes(CONFIG_FILE)
            ? ((await import(configUrl)).default ?? {})
            : null,
        },
        layout,
      ),
    );
  }

  const fileSet = new Set(repoFiles);
  const { changedFiles, addedFiles } = changes(root, base);
  // git lists files with "/", whatever the platform.
  const tool = toolPaths.map((toolPath) =>
    path.relative(root, toolPath).split(path.sep).join("/"),
  );
  return {
    packages,
    changedFiles,
    addedFiles,
    toolChanged: (changedFiles ?? []).some((file) =>
      tool.some(
        (toolPath) => file === toolPath || file.startsWith(`${toolPath}/`),
      ),
    ),
    hasFile: (file) => fileSet.has(file),
    readText,
    importCycles: (pkg) => findImportCycles(root, pkg),
  };
};

module.exports = { readWorkspace };
