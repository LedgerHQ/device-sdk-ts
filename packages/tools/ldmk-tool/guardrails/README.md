# Guardrails

Automated checks on the shape of the code. Two tools share the work, and they never overlap:

| Tool                                                        | Reads                                                                                   | Rules                                                                       | Runs in                                      |
| ----------------------------------------------------------- | --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | -------------------------------------------- |
| **ESLint** (`@ledgerhq/eslint-config-dsdk`)                 | one source file's imports                                                               | `deps/no-deep`, `layers/*` (except `no-circular`), the ESLint comment rules | the editor, and `Lint` in the `Checks` job   |
| **Guardrails script** (`ldmk-tool guardrails`, this folder) | every `package.json`, the file tree, and each package's whole import graph (for cycles) | `deps/*` (except `no-deep`), `layers/no-circular`, `tree/*`                 | the `Guardrails` job (informational for now) |

Undeclared imports (`TS2307`) are already caught by typecheck, and cycles between packages by Turbo. Cycles inside a package need the whole import graph, which ESLint doesn't see one file at a time: the script finds them with [dependency-cruiser](https://github.com/sverweij/dependency-cruiser).

## Running it

```bash
pnpm guardrails                                         # every package
pnpm ldmk-tool guardrails --package packages/signer/signer-eth
TURBO_SCM_BASE=origin/develop pnpm ldmk-tool guardrails --repo --affected
```

`--affected` checks only the packages with a file changed against `TURBO_SCM_BASE` (all of them when this folder changes), and turns on `tree/tested`. The script checks the working tree: tracked and untracked files, not ignored ones.

The role of a package comes from its path, as set by `roles` in [`rules.json`](rules.json): `packages/signer/signer-*` (except `signer-utils`) is a **signer kit**, `packages/transport/*` is a **transport**, and everything else has no role (only the `deps/*` rules, plus `tree/package-files` when it is published).

## Bending a rule

Every exception has a reason, written where the rule is checked.

- **ESLint rules:** `// eslint-disable-next-line <rule> -- <reason>` on the line before the import. In signer kits and transports, a disable comment without a reason, or a block or file-level `/* eslint-disable */`, fails lint.
- **Script rules:** a `guardrails.config.mjs` at the package root. `path` is a glob for `tree/*` rules (matched against the path the finding prints), and `package.json#<dependency>` for `deps/*` rules.

  ```js
  export default {
    exceptions: [
      {
        rule: "tree/registered",
        path: "docs",
        reason: "Why this kit has no docs page.",
      },
    ],
  };
  ```

## Adding a script rule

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

- `id` is also this README's anchor (`#tree-task-name`) and the name of its test file (`__tests__/rules/tree/task-name.test.mjs`): give every rule both.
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

### How the script is built

| Layer       | Files                                                                        | Holds                                                                                  | May require                                            |
| ----------- | ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| Domain      | `domain/package.cjs`, `domain/checks.cjs`, `domain/rules.cjs`                | packages, roles and the matcher, the check functions, rules and exceptions: no I/O     | `domain/`, `node:path`                                 |
| Application | `application/runGuardrails.cjs`                                              | the use case: pick the packages, run the rules, drop the excepted findings             | `domain/`                                              |
| Adapters    | `adapters/workspace.cjs`, `adapters/importCycles.cjs`, `adapters/report.cjs` | reading git and the file system; the import graph; printing the report                 | all of the above, node built-ins, `dependency-cruiser` |
| Wiring      | `index.cjs`                                                                  | loads `rules.json` and its check modules, passes them and the adapters to the use case | everything                                             |
| This repo   | `rules.json`, `dmkChecks.cjs`, this README                                   | the rules, the roles, the check kinds only DMK needs, the rule docs                    | `node:path`                                            |

The use case gets its inputs from `index.cjs`, so only the adapters touch git, the file system and dependency-cruiser.

### Using it in another repo

Everything but the "This repo" row knows nothing about DMK. To use it elsewhere, copy those files and write your own `rules.json`, rule docs and, if you need them, check modules. Then call `guardrails({ cwd, configFile })` from `index.cjs`.

What the other repo needs:

- **git and Node 22.5 or later** (for `path.matchesGlob`), plus `dependency-cruiser` for `no-runtime-cycles`.
- **Workspaces** in `pnpm-workspace.yaml` (a block list under `packages:`) or in the `workspaces` of the root `package.json` (npm, yarn, bun).
- **TypeScript packages with their code in `src/`**, and tests in `*.test.ts` files or `__tests__`-style folders. The file-tree checks and `no-runtime-cycles` read `src/`; the `package.json` checks don't care.

## Tests

Both tools are tested the same way: one test file per rule, named after the rule id, and one test that fails when a rule has no test file.

**Script** (`pnpm --filter @ledgerhq/ldmk-tool test`), in `__tests__/`:

| Folder or file                  | Tests                                                                                                                                      |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `rules/<group>/<rule>.test.mjs` | one rule of `rules.json` with its real parameters, through the real use case: a complete kit or transport, minus one thing                 |
| `engine/`                       | the parts any repo would copy: packages and roles, rules and exceptions, the use case, the report, reading git, the whole command, the CLI |
| `rules.test.mjs`                | every rule loads and has a test file and a README section; every check kind is used; the complete kit and transport pass every rule        |
| `helpers.mjs`                   | packages built from the real `rules.json`, a fake workspace, `reportOf(ruleId, pkg)`, throwaway git repos                                  |

`layers/no-circular` and the `engine/` tests of git, the whole command and the CLI work on throwaway folders: they run dependency-cruiser, git and `ldmk-tool guardrails` for real.

**ESLint presets** (`pnpm --filter @ledgerhq/eslint-config-dsdk test`), in `packages/config/eslint/__tests__/`:

| Folder or file                                  | Tests                                                                                             |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `layers/<rule>.test.js`, `deps/no-deep.test.js` | one guardrail rule: code it reports and code it accepts, at the file paths it applies to          |
| `eslint-comments/<rule>.test.js`                | the rules on disable comments                                                                     |
| `base.test.js`                                  | what the guardrails added to the base config                                                      |
| `presets.test.js`                               | every rule the presets turn on has a test file; every guardrail message links to its section here |
| `lint.js`                                       | lints a snippet as a file of a signer kit, a transport or any package                             |

---

## `deps`: who can I depend on?

<a id="deps-no-deep"></a>

### `deps/no-deep` (ESLint, signer kits and transports)

**Why:** an import of another package's internal file skips its API, and breaks when the file moves.
**Fix:** import `@ledgerhq/<package>` from its root. If what you need isn't exported, export it from that package's API.

<a id="deps-core-is-peer"></a>

### `deps/core-is-peer`

**Why:** the app and all its kits must share one instance of the Device Management Kit. A runtime copy can give the app two, and `instanceof` fails across them.
**Fix:** declare `@ledgerhq/device-management-kit` in `peerDependencies` and `devDependencies`, never in `dependencies`. Apps are not checked.

<a id="deps-context-module-kind"></a>

### `deps/context-module-kind`

**Why:** one form per package says who provides `@ledgerhq/context-module`: the app (peer + dev, like signer-eth) or the package itself (`dependencies`, like signer-solana). A mix leaves it unclear.
**Fix:** keep `dependencies` only, or `peerDependencies` + `devDependencies` only.

<a id="deps-no-duplicate-kind"></a>

### `deps/no-duplicate-kind`

**Why:** a dependency in both `dependencies` and `peerDependencies` says both "I bring it" and "the app provides it".
**Fix:** keep it in one of the two.

<a id="deps-no-public-to-private"></a>

### `deps/no-public-to-private`

**Why:** a private package is not on npm, so a published package that needs it at runtime can't be installed. Workspace links hide this in the repo.
**Fix:** drop the dependency, move it to `devDependencies` if it is only for tests or tooling, or publish the private package.

## `layers`: inside a package, who can import whom?

All of them are ESLint rules except `layers/no-circular`, which the script checks. Signer kits use `signerKit()` from `@ledgerhq/eslint-config-dsdk`, and transports use `transport()`. The ladder, from top to bottom: `api → DefaultSigner → use cases → app binder → device actions → tasks → commands`. Side folders (`shared/`, `clear-sign/`, `services/`, …) are open to every layer. Test files are not checked.

<a id="layers-index-only-api"></a>

### `layers/index-only-api`

**Why:** the public surface is decided in one file, `src/api/index.ts`.
**Fix:** `src/index.ts` only imports `reflect-metadata` and re-exports `@api/index`. Export anything else from `src/api/index.ts`.

<a id="layers-api-internal-type-only"></a>

### `layers/api-internal-type-only`

**Why:** public code that runs internal code makes that code public API: it can't change without a breaking change.
**Fix:** use `import type` (or `import { type X }`) for internal types, or move the value to `api/`. `api/index.ts`, the Builder and the factories may use internal values.

<a id="layers-ladder"></a>

### `layers/ladder`

**Why:** each layer can be tested and changed on its own, and upward imports are how cycles start.
**Fix:** import only from the layers below. Type imports may go up. Move shared code to a side folder or to the lower layer.

<a id="layers-command-is-leaf"></a>

### `layers/command-is-leaf`

**Why:** a command is one self-contained class per APDU, testable on its own.
**Fix:** a command imports no task, device action, app binder, service, use case or DefaultSigner code, types included. Move what it needs into `command/utils/` or into the command.

<a id="layers-command-no-command"></a>

### `layers/command-no-command`

**Why:** a change to one APDU must not reach another.
**Fix:** a command imports no other `*Command` module, types included. Move the shared constants or types to `command/utils/`.

<a id="layers-internal-not-exported"></a>

### `layers/internal-not-exported`

**Why:** an exported internal class is public API: apps use it, and it can't change without a breaking change.
**Fix:** a transport's `src/index.ts` exports nothing from `internal/`. Move the export to `api/`.

<a id="layers-no-circular"></a>

### `layers/no-circular` (script, signer kits and transports)

**Why:** a runtime import cycle can leave a value `undefined` (or throw) while the modules load, and no file in the cycle can be tested on its own. Type-only cycles are fine: they are erased at build time. Test files are not checked.
**Fix:** break the cycle. Most often one import only names types: make it `import type` (that is how btc's 8 cycles went, at `BtcAppBinder.ts`). Otherwise move the shared code to a lower layer or a side folder. The finding prints the whole chain, starting from its first file. A local import the check can't resolve is reported on the same rule, because a cycle through it would go unseen: fix the import or the `paths` in the package's `tsconfig.json`.

### ESLint comments

In signer kits and transports, `@eslint-community/eslint-comments/require-description` needs a ` -- <reason>` on every `eslint-disable`, and `@eslint-community/eslint-comments/no-use` allows only `eslint-disable-next-line` and `eslint-disable-line`. Everywhere, a disable comment that hides nothing is an error (`reportUnusedDisableDirectives`), so a fixed violation takes its comment with it.

## `tree`: are my files where they should be?

<a id="tree-required"></a>

### `tree/required`

**Why:** every kit and transport reads the same way, for people and for agents.
**Fix:** a kit has `src/index.ts`, `src/api/index.ts`, `src/api/Signer<X>.ts`, `src/api/Signer<X>Builder.ts`, `src/internal/DefaultSigner<X>.ts` and one `src/internal/app-binder/<Y>AppBinder.ts`. A transport has `src/index.ts` and exactly one `*Transport.ts`; web-hid, web-ble, node-hid and rn-ble also have an `*ApduSender.ts` and an `Errors.ts`.

<a id="tree-command-name"></a>

### `tree/command-name`

**Why:** the file name tells you the layer.
**Fix:** files directly in `command/` end in `Command.ts`. Helpers go in a sub-folder such as `command/utils/`.

<a id="tree-task-name"></a>

### `tree/task-name`

**Why:** the file name tells you the layer.
**Fix:** files directly in `task/` end in `Task.ts` or `TaskFactory.ts`. Helpers go in a sub-folder such as `task/utils/`.

<a id="tree-device-action-location"></a>

### `tree/device-action-location`

**Why:** each flow keeps its machine, types and tests together.
**Fix:** `device-action/<Name>/<Name>DeviceAction.ts`, with its helpers in the same folder. Only `*DeviceActionFactory.ts` files may sit directly in `device-action/`.

<a id="tree-file-case"></a>

### `tree/file-case`

**Why:** predictable names.
**Fix:** production files are `PascalCase` or `camelCase` (each `.`-separated part).

<a id="tree-folder-case"></a>

### `tree/folder-case`

**Why:** predictable names.
**Fix:** folders under `src/` are `kebab-case`. Device action folders are named after their device action (`PascalCase`).

<a id="tree-package-files"></a>

### `tree/package-files`

**Why:** a published package needs a README (its npm page) and a CHANGELOG, and every kit and transport builds, checks and tests the same way.
**Fix:** add `README.md` and `CHANGELOG.md`. Kits and transports also need the `build`, `lint`, `prettier`, `test` and `typecheck` scripts and an `exports` field.

<a id="tree-tested"></a>

### `tree/tested`

**Why:** it stops the test gaps from growing. Existing files are not checked.
**Fix:** each command, task, device action and use case **added in the PR** has a `<same name>.test.ts` next to it. Only runs with `--affected`.

<a id="tree-registered"></a>

### `tree/registered`

**Why:** a kit that is not registered can't be released with the release script, tried in the sample app, or found in the docs.
**Fix:** add the kit to `agent-files/scripts/release/config.cjs` (`release`), to `apps/sample/package.json` (`sample`), and add `apps/docs/content/docs/references/signers/<kit>.mdx` (`docs`). Or add an exception on that path, with the reason it is left out.

## Checks on the exceptions

<a id="guardrails-exception-reason"></a>

### `guardrails/exception-reason`

**Why:** an exception nobody can explain a year later can't be removed.
**Fix:** `guardrails.config.mjs` default-exports `{ exceptions: [...] }`, and every entry has a known `rule` id, a string `path` and a non-empty `reason`.
