// Check kinds only the Device Management Kit repo needs, added by the
// `checks` entry of rules.json. Same signature as ./domain/checks.cjs:
//   (pkg, params, { workspace, ruleIds }) → offending paths, "path" or { path, detail }
const { basename } = require("node:path").posix;

module.exports = {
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

  // The kit is in the release config (an alias that leads to it, and a display
  // name), in the sample app's dependencies, and has a docs page named after
  // its folder without "signer-".
  registered(
    pkg,
    { releaseConfig, sampleManifest, docsFolder },
    { workspace },
  ) {
    const sample = JSON.parse(workspace.readText(sampleManifest) ?? "{}");
    const docsPage = `${docsFolder}${pkg.folder.replace(/^signer-/, "")}.mdx`;
    const release = workspace.readText(releaseConfig) ?? "";
    const name = pkg.name.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
    const inRelease =
      new RegExp(`:\\s*"${name}"`).test(release) &&
      new RegExp(`"${name}"\\s*:`).test(release);
    return [
      ["release", inRelease],
      ["sample", pkg.name in (sample.dependencies ?? {})],
      ["docs", workspace.hasFile(docsPage)],
    ]
      .filter(([, registered]) => !registered)
      .map(([place]) => place);
  },
};
