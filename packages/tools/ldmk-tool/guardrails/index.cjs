// `ldmk-tool guardrails`: wires rules.json and the adapters into the use case.
const { formatReport } = require("./adapters/report.cjs");
const { readWorkspace } = require("./adapters/workspace.cjs");
const { runGuardrails } = require("./application/runGuardrails.cjs");
const checks = require("./domain/checks.cjs");
const { createRules } = require("./domain/rules.cjs");
const { rules: ruleSpecs } = require("./rules.json");

const TOOL_DIR = "packages/tools/ldmk-tool/guardrails/";

const loadRules = () => createRules(ruleSpecs, checks);

const guardrails = async ({ cwd, packageDir, affected, base }) => {
  const { rules, findings } = await runGuardrails(
    {
      readWorkspace: (options) => readWorkspace({ cwd, ...options }),
      loadRules,
      toolDir: TOOL_DIR,
    },
    { packageDir, affected, base },
  );
  return {
    findings,
    exitCode: findings.length ? 1 : 0,
    output: formatReport(findings, rules, {
      docs: `${TOOL_DIR}README.md`,
      githubActions: process.env.GITHUB_ACTIONS === "true",
    }),
  };
};

module.exports = { guardrails };
