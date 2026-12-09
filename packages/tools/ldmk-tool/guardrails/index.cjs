// `ldmk-tool guardrails`: wires a rules file and the adapters into the use case.
// Everything the repo decides is in the rules file (rules.json by default).
const fs = require("node:fs");
const path = require("node:path");

const { formatReport } = require("./adapters/report.cjs");
const { readWorkspace } = require("./adapters/workspace.cjs");
const { runGuardrails } = require("./application/runGuardrails.cjs");
const builtinChecks = require("./domain/checks.cjs");
const { createLayout } = require("./domain/package.cjs");
const { createRules } = require("./domain/rules.cjs");

// The rules file and the check modules it lists, resolved next to it.
const loadConfig = (configFile) => {
  const config = JSON.parse(fs.readFileSync(configFile, "utf8"));
  const checkFiles = (config.checks ?? []).map((file) =>
    path.resolve(path.dirname(configFile), file),
  );
  const checks = { ...builtinChecks };
  for (const file of checkFiles) {
    for (const [kind, check] of Object.entries(require(file))) {
      if (kind in checks) {
        throw new Error(`${file}: check kind "${kind}" exists`);
      }
      checks[kind] = check;
    }
  }
  return { config, checks, checkFiles };
};

const guardrails = async ({
  cwd,
  packageDir,
  affected,
  base,
  configFile = path.join(__dirname, "rules.json"),
}) => {
  const { config, checks, checkFiles } = loadConfig(configFile);
  const layout = createLayout(config);
  const { rules, findings } = await runGuardrails(
    {
      readWorkspace: (options) =>
        readWorkspace({
          cwd,
          layout,
          toolPaths: [__dirname, configFile, ...checkFiles],
          ...options,
        }),
      loadRules: () => createRules(config.rules, checks, layout.roles),
    },
    { packageDir, affected, base },
  );
  return {
    findings,
    exitCode: findings.length ? 1 : 0,
    output: formatReport(findings, rules, {
      docs: config.docs,
      githubActions: process.env.GITHUB_ACTIONS === "true",
    }),
  };
};

module.exports = { guardrails, loadConfig };
