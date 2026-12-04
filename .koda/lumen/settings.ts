/** This repo's settings for the generic Lumen upgrade plan (`.koda/plans/lumen-upgrade.ts`). */
export const settings = {
  baseBranch: "develop",
  /** Danger requires `<type>/no-issue-<description>`. Koda appends a unique suffix. */
  branchPrefix: "chore/no-issue-lumen-upgrade",
  /** Danger requires `<gitmoji> (<scope>): <Capitalized>`. */
  commitMessage: "⬆️ (repo): Upgrade Lumen to latest",
  /** Added to the PR on top of Cairn's `cairn` label. */
  labels: [],
  agentGuidance:
    'Follow AGENTS.md and the skills in .koda/skills. This run is unattended: do not wait for confirmation. Add a changeset for every published package (not "private": true) whose package.json or source files change, following .koda/skills/changeset/SKILL.md: one package per changeset, patch unless a migration changes its public API.',
  /** Updates the lockfile and installs after the bump. */
  relockCommand: "pnpm install --no-frozen-lockfile",
  verifyCommand: "timeout 1200 bash .koda/lumen/verify.sh",
  /** Runs after the bump, before the migrations. Empty to skip. */
  afterBumpCommand: "",
  /** Runs after the commit; what it changes is committed too. Empty to skip. */
  afterCommitCommand: "",
};
