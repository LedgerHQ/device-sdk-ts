/** The upgrade PR's title and body, in the repo's PR template. Koda replaces `<humanReview>` with what needs a human. */
export const pullRequest = {
  /** Danger requires `<gitmoji> (<scope>) [<ticket>]: <Capitalized>`. */
  title: "⬆️ (repo) [NO-ISSUE]: Upgrade Lumen to latest",
  body: `### 📝 Description

Automated Lumen upgrade, run by Koda from \`.koda/plans/lumen-upgrade.ts\`: bumps Lumen to latest, applies the Lumen migrations, and fixes what lint and typecheck report in the packages that use Lumen. Tests run in this PR's CI. Each Lumen release rebases this PR on \`develop\` and moves it to the new latest, so review its latest state.

### 👀 Needs a human

<humanReview>

### ❓ Context

- **JIRA or GitHub link**: DLS-1166, [ADR 027: Automated Lumen upgrades in consumer repos](https://ledgerhq.atlassian.net/wiki/spaces/DLS/pages/7689666642)
- **Feature**: Lumen upgrade

### ✅ Checklist

- [x] **Covered by automatic tests**: lint and typecheck of the packages that use Lumen, tests in CI
- [x] **Changeset is provided**
- [ ] **Documentation is up-to-date**
- [ ] **Copilot comments are handled**
- [ ] **Impact of the changes:**
  - Lumen-based UIs: devtools, mock server UI, sample`,
};
