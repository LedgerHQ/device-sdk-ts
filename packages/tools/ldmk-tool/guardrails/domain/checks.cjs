// Every check kind a rule in rules.json can name:
//   (pkg, params, { workspace, ruleIds }) → offending paths, "path" or { path, detail }
//   (or a promise of them)
// `params` is the rule's `check` object.
const { basename, dirname, matchesGlob } = require("node:path").posix;

const { matches } = require("./package.cjs");
const { parseExceptions } = require("./rules.cjs");

const manifestPath = (key) => `package.json#${key}`;

// Every folder under src/ that holds production source.
const sourceFolders = (pkg) =>
  new Set(
    pkg.sourceFiles.flatMap((file) => {
      const parts = dirname(file).split("/");
      return parts
        .map((_, index) => parts.slice(0, index + 1).join("/"))
        .slice(1);
    }),
  );

module.exports = {
  // --- package.json

  // A peer (with a dev copy for the package's own build), never a runtime dependency.
  "peer-dependency"({ dependencies: { runtime, peer, dev } }, { dependency }) {
    if (dependency in runtime) {
      return [{ path: manifestPath(dependency), detail: "in dependencies" }];
    }
    if (dependency in peer && !(dependency in dev)) {
      const detail = "peer, but not in devDependencies";
      return [{ path: manifestPath(dependency), detail }];
    }
    return [];
  },

  // Runtime only, or peer + dev (dev alone is fine), never a mix.
  "one-dependency-form"({ dependencies }, { dependency }) {
    const [isRuntime, isPeer, isDev] = ["runtime", "peer", "dev"].map(
      (section) => dependency in dependencies[section],
    );
    const mixed = (isRuntime && (isPeer || isDev)) || (isPeer && !isDev);
    return mixed ? [manifestPath(dependency)] : [];
  },

  // No name in both dependencies and peerDependencies.
  "no-duplicate-dependency": ({ dependencies: { runtime, peer } }) =>
    Object.keys(runtime)
      .filter((name) => name in peer)
      .map(manifestPath),

  // No runtime or peer dependency on a private workspace package.
  "no-private-dependency"(
    { dependencies: { runtime, peer } },
    _,
    { workspace },
  ) {
    const privateNames = new Set(
      workspace.packages
        .filter((other) => other.private)
        .map((other) => other.name),
    );
    return [...new Set([...Object.keys(runtime), ...Object.keys(peer)])]
      .filter((name) => privateNames.has(name))
      .map(manifestPath);
  },

  // --- imports

  // No runtime import cycle among the production files. A local import that
  // can't be resolved is reported too: a cycle through it would go unseen.
  async "no-runtime-cycles"(pkg, _, { workspace }) {
    const { cycles, unresolved } = await workspace.importCycles(pkg);
    return [
      ...cycles.map((chain) => ({ path: chain[0], detail: chain.join(" → ") })),
      ...unresolved.map(({ file, specifier }) => ({
        path: file,
        detail: `can't resolve "${specifier}", so cycles through it are not checked`,
      })),
    ];
  },

  // --- file tree

  // Each `files` glob matches "one" or "at least one" production source file.
  "required-files": (pkg, { files }) =>
    files
      .filter(({ when }) => matches(pkg, when))
      .flatMap(({ glob, count }) => {
        const found = pkg.sourceFiles.filter((file) =>
          matchesGlob(file, glob),
        ).length;
        const ok = count === "one" ? found === 1 : found >= 1;
        return ok
          ? []
          : [{ path: glob, detail: `expected ${count}, found ${found}` }];
      }),

  // Files directly in `folder` end in one of `suffixes` (sub-folders are not checked).
  "layer-file-names": (pkg, { folder, suffixes }) =>
    pkg.sourceFiles.filter(
      (file) =>
        basename(dirname(file)) === folder &&
        !suffixes.some((suffix) => file.endsWith(suffix)),
    ),

  // Each device action lives in <folder>/<Name>/<Name><entrySuffix>; only
  // *<factorySuffix> files sit directly in <folder>/.
  "device-action-folders"(pkg, { folder, entrySuffix, factorySuffix }) {
    const results = [];
    const hasEntry = new Map(); // <folder>/<Name> → has <Name><entrySuffix>
    for (const file of pkg.sourceFiles) {
      const [prefix, rest] = file.split(`/${folder}/`);
      if (rest === undefined) continue;
      const [name, ...inside] = rest.split("/");
      if (inside.length === 0) {
        if (!name.endsWith(factorySuffix)) results.push(file);
        continue;
      }
      const actionFolder = `${prefix}/${folder}/${name}`;
      const isEntry = inside.join("/") === `${name}${entrySuffix}`;
      hasEntry.set(actionFolder, hasEntry.get(actionFolder) || isEntry);
      if (!isEntry && file.endsWith(entrySuffix)) results.push(file);
    }
    for (const [actionFolder, found] of hasEntry) {
      if (!found) {
        const detail = `no ${basename(actionFolder)}${entrySuffix}`;
        results.push({ path: actionFolder, detail });
      }
    }
    return results;
  },

  // Each .-separated part of a production file name matches `pattern`.
  "file-case": (pkg, { pattern }) =>
    pkg.sourceFiles.filter((file) =>
      basename(file)
        .replace(/(\.d)?\.tsx?$/, "")
        .split(".")
        .some((part) => !new RegExp(pattern).test(part)),
    ),

  // Every source folder matches `pattern`, or an `allow` pattern for its parent.
  "folder-case": (pkg, { pattern, allow = [] }) =>
    [...sourceFolders(pkg)].filter((folder) => {
      const name = basename(folder);
      const parent = basename(dirname(folder));
      return (
        !new RegExp(pattern).test(name) &&
        !allow.some(
          (entry) =>
            entry.parent === parent && new RegExp(entry.pattern).test(name),
        )
      );
    }),

  // Root files, package.json scripts and package.json fields that must exist.
  "package-files": (pkg, { require: entries }) =>
    entries
      .filter(({ when }) => matches(pkg, when))
      .flatMap(({ files = [], scripts = [], fields = [] }) => [
        ...files.filter((file) => !pkg.files.includes(file)),
        ...scripts
          .filter((script) => !(script in (pkg.manifest.scripts ?? {})))
          .map((script) => manifestPath(`scripts.${script}`)),
        ...fields.filter((field) => !pkg.manifest[field]).map(manifestPath),
      ]),

  // A source file the change added, ending in one of `suffixes`, has a
  // <same name>.test.ts. Without a base to compare with, nothing is checked.
  "tested-when-added": (pkg, { suffixes }, { workspace }) =>
    workspace.addedFiles === null
      ? []
      : pkg.sourceFiles.filter(
          (file) =>
            suffixes.some((suffix) => file.endsWith(suffix)) &&
            workspace.addedFiles.has(`${pkg.dir}/${file}`) &&
            !pkg.files.includes(file.replace(/\.ts$/, ".test.ts")),
        ),

  // The kit is in the release config, in the sample app's dependencies, and
  // has a docs page named after its folder without "signer-".
  registered(
    pkg,
    { releaseConfig, sampleManifest, docsFolder },
    { workspace },
  ) {
    const sample = JSON.parse(workspace.readText(sampleManifest) ?? "{}");
    const docsPage = `${docsFolder}${pkg.folder.replace(/^signer-/, "")}.mdx`;
    return [
      [
        "release",
        (workspace.readText(releaseConfig) ?? "").includes(`"${pkg.name}"`),
      ],
      ["sample", pkg.name in (sample.dependencies ?? {})],
      ["docs", workspace.hasFile(docsPage)],
    ]
      .filter(([, registered]) => !registered)
      .map(([place]) => place);
  },

  // Every entry of guardrails.config.mjs names a known rule, a path and a reason.
  "valid-exceptions": (pkg, _, { ruleIds }) =>
    parseExceptions(pkg.guardrailsConfig, ruleIds).problems,
};
