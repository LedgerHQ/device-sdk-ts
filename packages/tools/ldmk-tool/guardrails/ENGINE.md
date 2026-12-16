# Guardrails engine

The part of `ldmk-tool guardrails` that knows nothing about the Device Management Kit: it reads a workspace, runs the rules of a `rules.json` on each package, and prints what fails. What this repo asks of it (its rules, roles and rule docs) is in [`rules.json`](rules.json) and [README.md](README.md).

## Running it

```bash
ldmk-tool guardrails --repo                  # every workspace package
ldmk-tool guardrails --package <dir>         # one package, by its directory
ldmk-tool guardrails --repo --affected       # only the packages with a file changed against TURBO_SCM_BASE
```

From code, `guardrails({ cwd, packageDir, affected, base, configFile })` in [`index.cjs`](index.cjs) returns `{ findings, exitCode, output }`: the caller prints `output` and exits with `exitCode`. `base` is a git ref: it turns on the rules that compare with it (`tree/tested`), and `affected` limits the run to the packages changed against it. The CLI passes `TURBO_SCM_BASE` whenever it is set; the engine doesn't read the environment.

## Rules and check kinds

Every rule is an entry of the `rules` list in [`rules.json`](rules.json): what it says, which packages it applies to, and which check it runs with which parameters.

```json
{
  "id": "tree/task-name",
  "appliesTo": { "role": "signer-kit" },
  "why": "The file name tells you the layer.",
  "fix": "Files directly in task/ end in Task.ts or TaskFactory.ts.",
  "check": {
    "kind": "layer-file-names",
    "folder": "task",
    "suffixes": ["Task.ts", "TaskFactory.ts"]
  }
}
```

- `id` is also its anchor in [README.md](README.md) (`#tree-task-name`) and the name of its test file (`__tests__/rules/tree/task-name.test.mjs`): give every rule both.
- `appliesTo` (and `when` inside a check) selects packages on their facts: `role` (one of the `roles` in `rules.json`), `folder`, `private` and `isApp`. Every key must match, a list matches any of its values, `anyOf` matches any of its matchers, and a missing or empty matcher matches every package.
- `check.kind` names a function in [`domain/checks.cjs`](domain/checks.cjs) (any repo) or [`dmkChecks.cjs`](dmkChecks.cjs) (this repo only); the rest of `check` is its parameters. A comment on each function says what it checks.

A rule that reuses an existing check is a JSON change only. A new kind of check is one more function, `(pkg, params, { workspace, ruleIds }) => offending paths`: in `domain/checks.cjs` if any repo could use it, else in `dmkChecks.cjs`. A rule with an unknown check kind, package fact or role fails when `rules.json` is loaded, not halfway through a run.

The rest of `rules.json` describes the repo:

| Key      | What it says                                                                                                           |
| -------- | ---------------------------------------------------------------------------------------------------------------------- |
| `roles`  | each role, and the package paths that have it, as globs (`"!glob"` takes a path back). A package has at most one role. |
| `apps`   | the paths of the apps (`isApp`), as globs                                                                              |
| `docs`   | where the rules are documented, a path or a URL: each failure prints it with the rule's anchor                         |
| `checks` | modules with more check kinds, relative to `rules.json`                                                                |

## How it is built

| Layer       | Files                                                                        | Holds                                                                                  | May require                                            |
| ----------- | ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| Domain      | `domain/package.cjs`, `domain/checks.cjs`, `domain/rules.cjs`                | packages, roles and the matcher, the check functions, rules and exceptions: no I/O     | `domain/`, `node:path`                                 |
| Application | `application/runGuardrails.cjs`                                              | the use case: pick the packages, run the rules, drop the excepted findings             | `domain/`                                              |
| Adapters    | `adapters/workspace.cjs`, `adapters/importCycles.cjs`, `adapters/report.cjs` | reading git and the file system; the import graph; printing the report                 | all of the above, node built-ins, `dependency-cruiser` |
| Wiring      | `index.cjs`                                                                  | loads `rules.json` and its check modules, passes them and the adapters to the use case | everything                                             |
| This repo   | `rules.json`, `dmkChecks.cjs`, [README.md](README.md)                        | the rules, the roles, the check kinds only DMK needs, the rule docs                    | `node:path`                                            |

The use case gets its inputs from `index.cjs`, so only the adapters touch git, the file system and dependency-cruiser.

## Using it in another repo

Everything but the "This repo" row knows nothing about the DMK. To use it elsewhere:

1. Copy `domain/`, `adapters/`, `application/`, `index.cjs` and this file.
2. Write a `rules.json` (`roles`, `apps`, `rules`, `docs`) and, for check kinds only your repo needs, a module listed under `checks` (see `dmkChecks.cjs`).
3. Call `guardrails()` from a command or a script, as [`../cli.cjs`](../cli.cjs) does.

What the other repo needs, because the engine assumes it:

- **git**: the file list comes from `git ls-files`, and `--affected` uses `git merge-base` and `git diff`.
- **Node 22.5 or later** (for `path.matchesGlob`).
- **Workspaces** in `pnpm-workspace.yaml` (a block list under `packages:`) or in the `workspaces` of the root `package.json` (npm, yarn, bun).
- **Production source is `.ts` and `.tsx` files under `src/`**, without `*.test.ts(x)` files and `__tests__/`, `__mocks__/`, `__fixtures__/` or `__test-utils__/` folders. This is fixed in `domain/package.cjs`, not configurable. The file-tree checks and `no-runtime-cycles` read it; the `package.json` checks don't care.
- **`dependency-cruiser`**, only for `no-runtime-cycles`, and each package's `tsconfig.json` for its path aliases (`@api/*`, …).
- **Exceptions** in a `guardrails.config.mjs` at the package root: `export default { exceptions: [{ rule, path, reason }] }`.

It has not been run in another repo yet.
