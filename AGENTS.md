# AI Agent Guidelines

AI agents contributing to this repository must follow project conventions.

## Description

The Device Management Kit (DMK) is a TypeScript library that provides easy communication with Ledger devices.

## Documentation

- [README.md](README.md)
- [CONTRIBUTING.md](CONTRIBUTING.md) - Full contribution guidelines (branch naming, commits, PRs, changesets)

## Tools

- **proto** is used as the toolchain manager to install the right version of every tool.
- **pnpm** is used as the package manager to install all the dependencies.
- Use `gh` CLI (if available) for GitHub operations (create/update PRs, view workflows, comments, etc.)

## Guardrails (informational)

- `pnpm guardrails` checks every `package.json`, the file tree and runtime import cycles (`deps/*`, `tree/*`, `layers/no-circular`). `pnpm ldmk-tool guardrails --package <dir>` checks one package.
- `pnpm lint` in a signer kit or transport checks its layers (`layers/*`).
- Fix what they report instead of adding an exception. Rules, fixes and exceptions: [packages/tools/ldmk-tool/guardrails/README.md](packages/tools/ldmk-tool/guardrails/README.md).

## Cursor Skills

Skills are activated automatically when the user's request matches a trigger phrase.

| Skill | Trigger | Description |
|-------|---------|-------------|
| [Release Packages](.cursor/skills/release/SKILL.md) | `release`, `/release` | Orchestrates the full release flow using scripts in `.cursor/scripts/release/` |
| [Backmerge](.cursor/skills/backmerge/SKILL.md) | `backmerge`, `/backmerge` | Backmerge release into develop after PR merges |

## Cursor Commands

Commands are invoked explicitly by the user (via the command palette or `/` prefix).

| Command | Description |
|---------|-------------|
| [commit](.cursor/commands/commit.md) | Create a commit following gitmoji conventions |
| [changeset](.cursor/commands/changeset.md) | Create a changeset for a package |
| [create-pr](.cursor/commands/create-pr.md) | Create a GitHub PR with proper title, changeset, and CI validation |
| [trigger-snapshot-release](.cursor/commands/trigger-snapshot-release.md) | Trigger the snapshot release CI workflow |

## Cursor Rules

Rules provide context to agents when relevant (not always applied).

| Rule | Description |
|------|-------------|
| [commit.mdc](.cursor/rules/commit.mdc) | Gitmoji commit message format and signing requirements |
| [changeset.mdc](.cursor/rules/changeset.mdc) | Changeset creation guidelines (one package per changeset, bump types) |

## Cursor Hooks

Hooks run automatically on agent events. Configured in [.cursor/hooks.json](.cursor/hooks.json).

| Hook | Event | Description |
|------|-------|-------------|
| [format.cjs](.cursor/scripts/hooks/format.cjs) | `afterFileEdit` | Auto-formats edited files with Prettier |
| [post-task-checks.cjs](.cursor/scripts/hooks/post-task-checks.cjs) | `stop` | Runs tests, lint, and typecheck on changed packages |

## GitHub Copilot Review

Copilot reviews PRs using these instruction files:

| File | Scope |
|------|-------|
| [copilot-instructions.md](.github/copilot-instructions.md) | Repo-wide review rules (focus areas, intentional patterns not to flag) |
| [instructions/](.github/instructions/) | Path-scoped rules (`applyTo`): signers, device actions, transports, tests, apps, CI |

When you change a repo convention (lint rules, architecture, changeset policy), update these files too. Put rules that only apply to some paths in a scoped `instructions/` file, not in the repo-wide file.

## Sandbox permissions

The following commands require `required_permissions: ["all"]` because the default sandbox blocks post-install scripts, native module builds, or network access they need:

- `pnpm install` / `pnpm i`
- Any command that calls the GitHub API via `gh` (e.g. `gh auth status`, release scripts that fetch PR metadata)
