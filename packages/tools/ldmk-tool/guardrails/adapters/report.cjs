// Turns findings into text, with GitHub Actions annotations when asked.
// Sorted, so two runs print the same thing.
const compare = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

const escapeAnnotation = (text) =>
  text.replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");

const describe = ({ path, detail }) => (detail ? `${path} (${detail})` : path);

// One block per package and rule: the paths, then why, fix and docs once.
// `docs` is a path or URL; each rule id is an anchor in it.
const formatReport = (findings, rules, { docs, githubActions = false }) => {
  const rulesById = new Map(rules.map((rule) => [rule.id, rule]));
  const sorted = [...findings].sort(
    (a, b) =>
      compare(a.package, b.package) ||
      compare(a.rule, b.rule) ||
      compare(a.path, b.path),
  );
  const blocks = new Map();
  for (const finding of sorted) {
    const key = `${finding.package}  ${finding.rule}`;
    blocks.set(key, [...(blocks.get(key) ?? []), finding]);
  }

  const lines = [];
  for (const group of blocks.values()) {
    const { rule: id, package: name } = group[0];
    const rule = rulesById.get(id);
    lines.push(
      `✖ ${id}  ${name}`,
      ...group.map((finding) => `    ${describe(finding)}`),
      `  Why:  ${rule.why}`,
      `  Fix:  ${rule.fix}`,
      ...(docs ? [`  Docs: ${docs}#${id.replace(/\//g, "-")}`] : []),
      "",
    );
    if (githubActions) {
      lines.push(
        ...group.map(
          (finding) =>
            `::error file=${finding.file},title=${id}::${escapeAnnotation(
              `${describe(finding)}: ${rule.why} ${rule.fix}`,
            )}`,
        ),
      );
    }
  }
  lines.push(
    findings.length
      ? `Guardrails: ${findings.length} finding(s)`
      : "Guardrails: no findings",
  );
  return lines.join("\n");
};

module.exports = { formatReport };
