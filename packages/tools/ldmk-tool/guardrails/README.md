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

All `deps/*` rules but `no-deep` read `package.json`. Their findings print `package.json#<dependency>`, which is also the `path` of an exception.

<a id="deps-no-deep"></a>

### `deps/no-deep` (ESLint, signer kits and transports)

- **Applies to:** every `.ts` and `.tsx` file of a signer kit or transport, test files included, and type imports too.
- **Checks:** no import of a path inside another `@ledgerhq/*` package. Subpaths of other packages, such as `rxjs/operators`, are fine.
- **Why:** an import of another package's internal file skips its API, and breaks when the file moves.
- **Fix:** import `@ledgerhq/<package>` from its root. If what you need isn't exported, export it from that package's API.

```ts
import { DeviceActionStatus } from "@ledgerhq/device-management-kit"; // ✔
import { something } from "@ledgerhq/device-management-kit/lib/cjs/src/x"; // ✖
```

<a id="deps-core-is-peer"></a>

### `deps/core-is-peer`

- **Applies to:** every workspace package but the apps (`apps/*`) that declares `@ledgerhq/device-management-kit`.
- **Checks:** it is not in `dependencies` (reported as "in dependencies"), and if it is in `peerDependencies` it is in `devDependencies` too (reported as "peer, but not in devDependencies").
- **Why:** the app and all its kits must share one instance of the Device Management Kit. A runtime copy can give the app two, and `instanceof` fails across them.
- **Fix:** declare `@ledgerhq/device-management-kit` in `peerDependencies` and `devDependencies`, never in `dependencies`.

<a id="deps-context-module-kind"></a>

### `deps/context-module-kind`

- **Applies to:** every workspace package that declares `@ledgerhq/context-module`, apps included.
- **Checks:** one of three forms: `dependencies` only, `peerDependencies` + `devDependencies`, or `devDependencies` only (tests and tooling). Anything else is a mix: `dependencies` with either of the others, or `peerDependencies` without `devDependencies`.
- **Why:** one form per package says who provides `@ledgerhq/context-module`: the app (peer + dev, like signer-eth) or the package itself (`dependencies`, like signer-solana). A mix leaves it unclear.
- **Fix:** keep `dependencies` only, or `peerDependencies` + `devDependencies` only.

<a id="deps-no-duplicate-kind"></a>

### `deps/no-duplicate-kind`

- **Applies to:** every workspace package.
- **Checks:** no name is in both `dependencies` and `peerDependencies`. `devDependencies` don't count: a peer always has a dev copy.
- **Why:** a dependency in both says both "I bring it" and "the app provides it".
- **Fix:** keep it in one of the two.

<a id="deps-no-public-to-private"></a>

### `deps/no-public-to-private`

- **Applies to:** every published package (no `"private": true` in its `package.json`).
- **Checks:** no `dependencies` or `peerDependencies` entry names a workspace package that is private. `devDependencies` are fine.
- **Why:** a private package is not on npm, so a published package that needs it at runtime can't be installed. Workspace links hide this in the repo.
- **Fix:** drop the dependency, move it to `devDependencies` if it is only for tests or tooling, or publish the private package.

## `layers`: inside a package, who can import whom?

All of them are ESLint rules except `layers/no-circular`, which the script checks. Signer kits use `signerKit()` from `@ledgerhq/eslint-config-dsdk`, and transports use `transport()`. The ladder, from top to bottom: `api → DefaultSigner → use cases → app binder → device actions → tasks → commands`. Side folders (`shared/`, `clear-sign/`, `services/`, …) are open to every layer. Test files (`*.test.ts`, `__tests__/`, `__mocks__/`, `__fixtures__/`) are not checked.

`layers/api-internal-type-only`, `layers/ladder` and `layers/command-is-leaf` read the import path as written, through the `@api/…` and `@internal/…` aliases of the package's `tsconfig.json`. A relative import across layers (`../../use-cases/…`) is not seen: import across layers through the aliases. API models (`@api/model/…`) can be imported from any layer.

<a id="layers-index-only-api"></a>

### `layers/index-only-api`

- **Applies to:** `src/index.ts` of a signer kit.
- **Checks:** every import and export in it comes from exactly `@api/index` or `reflect-metadata`, types included.
- **Why:** the public surface is decided in one file, `src/api/index.ts`.
- **Fix:** `src/index.ts` only imports `reflect-metadata` and re-exports `@api/index`. Export anything else from `src/api/index.ts`.

```ts
// src/index.ts
import "reflect-metadata"; // ✔
export * from "@api/index"; // ✔
export { type Foo } from "@api/model/Foo"; // ✖ export it from src/api/index.ts
```

<a id="layers-api-internal-type-only"></a>

### `layers/api-internal-type-only`

- **Applies to:** files under `src/api/` of a signer kit, except `src/api/index.ts`, `*Builder.ts` and `*Factory.ts`: those wire the kit together and need internal values.
- **Checks:** an import from `@internal/…` only names types.
- **Why:** public code that runs internal code makes that code public API: it can't change without a breaking change.
- **Fix:** use `import type` (or `import { type X }`) for internal types, or move the value to `api/`.

```ts
// src/api/model/SignerFooOptions.ts
import { type Network } from "@internal/shared/Network"; // ✔
import { DEFAULT_NETWORK } from "@internal/shared/Network"; // ✖ a value
```

<a id="layers-ladder"></a>

### `layers/ladder`

- **Applies to:** the use cases, app binders, device actions and tasks of a signer kit (table below).
- **Checks:** a value import from a layer above. Type imports may go up.
- **Why:** each layer can be tested and changed on its own, and upward imports are how cycles start.
- **Fix:** import only from the layers below. Move shared code to a side folder or to the lower layer.

Each layer can't import what the layers above it can't, plus its own row:

| Files                                                                            | Can't import (values)                                                             |
| -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| use cases: `src/internal/use-cases/**`, `src/internal/*/use-case/**` (eth style) | `@api`, `@api/index`, `@api/Signer*`, `@internal/DefaultSigner*`                  |
| app binders: `src/internal/app-binder/*.ts` (directly in the folder)             | and the use cases: `@internal/use-cases/…`, `@internal/*/use-case/…`              |
| device actions: `src/internal/app-binder/device-action/**`                       | and the app binders: `@internal/app-binder/*AppBinder`                            |
| tasks: `src/internal/app-binder/task/**`                                         | and the device actions: `@internal/app-binder/device-action/…`                    |
| commands                                                                         | see [`layers/command-is-leaf`](#layers-command-is-leaf): stricter, types included |

```ts
// src/internal/app-binder/task/SignTransactionTask.ts
import { type SignerFoo } from "@api/SignerFoo"; // ✔ a type
import { GetConfigCommand } from "@internal/app-binder/command/GetConfigCommand"; // ✔ below
import { SignDeviceAction } from "@internal/app-binder/device-action/Sign/SignDeviceAction"; // ✖ above
```

<a id="layers-command-is-leaf"></a>

### `layers/command-is-leaf`

- **Applies to:** files under `src/internal/app-binder/command/` of a signer kit.
- **Checks:** no import, types included, from anything a task can't import, nor from `@internal/app-binder/task/…` or `@internal/app-binder/services/…`. Commands, `command/utils/`, API models, side folders and external packages are fine.
- **Why:** a command is one self-contained class per APDU, testable on its own.
- **Fix:** move what the command needs into `command/utils/` or into the command.

<a id="layers-command-no-command"></a>

### `layers/command-no-command`

- **Applies to:** files under `src/internal/app-binder/command/` of a signer kit, except `command/utils/`.
- **Checks:** no import, types included, of another command: a module named `*Command`, imported as `./…/<Name>Command` or `@internal/…/command/…/<Name>Command`. Other modules in `command/` are fine (`./handlers/GetPreimageCommandHandler`).
- **Why:** a change to one APDU must not reach another.
- **Fix:** move the shared constants or types to `command/utils/`.

<a id="layers-internal-not-exported"></a>

### `layers/internal-not-exported`

- **Applies to:** `src/index.ts` of a transport.
- **Checks:** no import or export from `./internal` or `@internal`, or below them, types included.
- **Why:** an exported internal class is public API: apps use it, and it can't change without a breaking change.
- **Fix:** move the export to `api/`.

<a id="layers-no-circular"></a>

### `layers/no-circular` (script, signer kits and transports)

- **Applies to:** the production files under `src/` of a signer kit or transport, with the `paths` of its own `tsconfig.json`.
- **Checks:** no runtime import cycle. A cycle with an `import type` link in it is fine, and so is a cycle through a test file. A local import (relative or through a `tsconfig.json` alias) that can't be resolved is reported too, because a cycle through it would go unseen. An npm package that can't be resolved is left to typecheck.
- **Why:** a runtime import cycle can leave a value `undefined` (or throw) while the modules load, and no file in the cycle can be tested on its own. Type-only cycles are erased at build time.
- **Fix:** break the cycle. Most often one import only names types: make it `import type` (that is how btc's 8 cycles went, at `BtcAppBinder.ts`). Otherwise move the shared code to a lower layer or a side folder. For an unresolved import, fix the import or the `paths` in the package's `tsconfig.json`.
- **Exception:** a finding prints the cycle's first file, then the whole chain (`src/a.ts (src/a.ts → src/b.ts → src/a.ts)`). The `path` of an exception is that first file.

### ESLint comments

In signer kits and transports (production files only), a disable comment has rules of its own, since it is how a layer rule gets switched off:

- `@eslint-community/eslint-comments/require-description`: every `eslint-disable` comment ends with ` -- <reason>`.
- `@eslint-community/eslint-comments/no-use`: only `eslint-disable-next-line` and `eslint-disable-line`. A block `/* eslint-disable … */` or a whole-file disable fails.

Everywhere, a disable comment that hides nothing is an error (`reportUnusedDisableDirectives`), so a fixed violation takes its comment with it.

```ts
// eslint-disable-next-line layers/ladder -- Reads the config before the app binder exists.
import { DefaultSignerFoo } from "@internal/DefaultSignerFoo"; // ✔
```

## `tree`: are my files where they should be?

The `tree/*` rules read the package's file list from git: tracked and untracked files, not ignored ones. Only production source counts: `.ts` and `.tsx` files under `src/`, without `*.test.ts` files and `__tests__/`, `__mocks__/`, `__fixtures__/` or `__test-utils__/` folders. The `path` of an exception is a glob, matched against the path the finding prints.

<a id="tree-required"></a>

### `tree/required`

- **Applies to:** signer kits and transports.
- **Checks:** each glob below matches exactly one production file ("one") or at least one. A finding prints the glob and what was found (`src/api/Signer*Builder.ts (expected one, found 0)`).
- **Why:** every kit and transport has the same entry points, so people and agents find their way around any of them.
- **Fix:** add the missing entry point, or rename the file to match.

| Who                                | Glob                                    | Count        |
| ---------------------------------- | --------------------------------------- | ------------ |
| kits and transports                | `src/index.ts`                          | one          |
| kits                               | `src/api/index.ts`                      | one          |
| kits                               | `src/api/Signer*Builder.ts`             | one          |
| kits                               | `src/internal/DefaultSigner*.ts`        | one          |
| kits                               | `src/internal/app-binder/*AppBinder.ts` | at least one |
| transports                         | `src/**/*Transport.ts`                  | one          |
| web-hid, web-ble, node-hid, rn-ble | `src/**/*ApduSender.ts`                 | at least one |
| web-hid, web-ble, node-hid, rn-ble | `src/**/Errors.ts`                      | at least one |

<a id="tree-command-name"></a>

### `tree/command-name`

- **Applies to:** signer kits: files directly in a `command/` folder. Sub-folders are not checked.
- **Checks:** the file name ends in `Command.ts`.
- **Why:** the file name tells you the layer.
- **Fix:** rename the file, or move a helper to a sub-folder such as `command/utils/`.

<a id="tree-task-name"></a>

### `tree/task-name`

- **Applies to:** signer kits: files directly in a `task/` folder. Sub-folders are not checked.
- **Checks:** the file name ends in `Task.ts` or `TaskFactory.ts`.
- **Why:** the file name tells you the layer.
- **Fix:** rename the file, or move a helper to a sub-folder such as `task/utils/`.

<a id="tree-device-action-location"></a>

### `tree/device-action-location`

- **Applies to:** signer kits: files under a `device-action/` folder.
- **Checks:** three things:
  - a file directly in `device-action/` is a `*DeviceActionFactory.ts`
  - each `device-action/<Name>/` folder has a `<Name>DeviceAction.ts` (the finding is on the folder)
  - no other `*DeviceAction.ts` file sits in it, in a sub-folder or under another name
- **Why:** each flow keeps its machine, types and tests together in its own folder.
- **Fix:** move the device action to `device-action/<Name>/<Name>DeviceAction.ts`, with its helpers in that folder or below.

```
device-action/
  SignTransactionDeviceActionFactory.ts     ✔
  SignTransaction/
    SignTransactionDeviceAction.ts          ✔
    SignTransactionDeviceActionTypes.ts     ✔ a helper
  GetAddressDeviceAction.ts                 ✖ not in its own folder
```

<a id="tree-file-case"></a>

### `tree/file-case`

- **Applies to:** production files of signer kits and transports.
- **Checks:** without its `.ts`, `.tsx` or `.d.ts` ending, each `.`-separated part of the name is letters and digits, starting with a letter: no `-` or `_`.
- **Why:** predictable names.
- **Fix:** rename the file in `PascalCase` or `camelCase`: `GetAddressCommand.ts`, `apduUtils.ts` and `Foo.types.ts` pass, `get-address.ts` and `apdu_utils.ts` don't.

<a id="tree-folder-case"></a>

### `tree/folder-case`

- **Applies to:** signer kits and transports: every folder under `src/` that holds production files, directly or below.
- **Checks:** the folder name is `kebab-case` (lowercase letters and digits, joined by `-`). A folder directly in `device-action/` may be `PascalCase` instead.
- **Why:** predictable names.
- **Fix:** rename the folder: `app-binder/` passes, `appBinder/` and `app_binder/` don't. Name a device action folder after its device action.

<a id="tree-package-files"></a>

### `tree/package-files`

- **Applies to:** signer kits, transports and every published package.
- **Checks:** `README.md` and `CHANGELOG.md` at the package root. Kits and transports also need the `build`, `lint`, `prettier`, `test` and `typecheck` scripts and an `exports` field in `package.json`.
- **Why:** a published package needs a README (its npm page) and a CHANGELOG, and every kit and transport builds, checks and tests the same way.
- **Fix:** add what's missing.
- **Exception:** the path is the file (`README.md`), the script (`package.json#scripts.test`) or the field (`package.json#exports`).

<a id="tree-tested"></a>

### `tree/tested`

- **Applies to:** signer kits, with `--affected` only: it needs a base to compare with.
- **Checks:** each production file the change added (new against the merge-base with `TURBO_SCM_BASE`, or untracked) ending in `Command.ts`, `Task.ts`, `DeviceAction.ts` or `UseCase.ts` has a `<same name>.test.ts` in the same folder.
- **Why:** it stops the test gaps from growing. Existing files are not checked.
- **Fix:** add the test next to the new file.

<a id="tree-registered"></a>

### `tree/registered`

- **Applies to:** signer kits.
- **Checks:** the kit is in three places, each reported by its name:
  - `release`: its package name, in quotes, in `agent-files/scripts/release/config.cjs`
  - `sample`: in the `dependencies` of `apps/sample/package.json`
  - `docs`: a page at `apps/docs/content/docs/references/signers/<folder without "signer-">.mdx` (`signer-eth` → `eth.mdx`)
- **Why:** a kit that is not registered can't be released with the release script, tried in the sample app, or found in the docs.
- **Fix:** add the kit where it's missing. Or, if it is left out on purpose, add an exception on `release`, `sample` or `docs`, with the reason.

## Checks on the exceptions

<a id="guardrails-exception-reason"></a>

### `guardrails/exception-reason`

- **Applies to:** every package with a `guardrails.config.mjs`.
- **Checks:** the file default-exports `{ exceptions: [...] }`, and every entry has the id of a script rule as `rule` (ESLint rules are bent with a comment instead), a string `path` and a non-empty `reason`. An invalid entry excepts nothing, and is reported with its content.
- **Why:** an exception nobody can explain a year later can't be removed.
- **Fix:** fix the entry, or remove it if the finding it covered is gone.
